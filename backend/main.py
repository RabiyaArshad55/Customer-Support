# main.py - FastAPI Multi-Agent Support System
import os
import sqlite3
import uuid
from typing import List, Optional
from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from google import genai
from google.genai import types

from database import init_db, get_db_connection, check_duplicate_transactions, mark_transaction_refunded
from rag import init_rag_system, query_rag_context

app = FastAPI(title="AI Customer Support Multi-Agent API", version="1.0.0")

# Enable CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Gemini Client
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
ai = genai.Client(api_key=GEMINI_API_KEY) if GEMINI_API_KEY else None

# Startup Event: Initialize SQLite DB and ChromaDB RAG Knowledge Base
@app.on_event("startup")
def startup_event():
    init_db()
    init_rag_system()

# Request & Response Models
class ChatRequest(BaseModel):
    user_id: str = "usr_john"
    message: str

class ChatResponse(BaseModel):
    ticket_id: str
    category: str
    confidence: float
    agent_name: str
    response: str
    refund_status: Optional[str] = None
    retrieved_context: List[str]
    execution_trace: List[str]

# ==========================================
# 1. ROUTER AGENT (Gemini Classification)
# ==========================================
def router_agent(user_message: str) -> tuple[str, float, str]:
    """Classifies user message into Billing, Technical Support, or Refund"""
    if not ai:
        # Fallback keyword logic if API key not set
        msg_lower = user_message.lower()
        if "twice" in msg_lower or "duplicate" in msg_lower or "refund" in msg_lower:
            return "Refund", 0.95, "Keyword match: duplicate/refund"
        if "bill" in msg_lower or "invoice" in msg_lower or "charge" in msg_lower:
            return "Billing", 0.90, "Keyword match: billing/invoice"
        return "Technical Support", 0.85, "Default fallback category"

    prompt = f"""You are the Lead Routing Classifier for a customer support system.
Classify the following query into EXACTLY ONE category:
1. Billing
2. Technical Support
3. Refund

User message: "{user_message}"
Return JSON format with fields: category, confidence (0.0 - 1.0), reasoning.
"""
    try:
        res = ai.models.generate_content(
            model="gemini-3.6-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json"
            )
        )
        import json
        data = json.loads(res.text)
        return data.get("category", "Technical Support"), data.get("confidence", 0.9), data.get("reasoning", "")
    except Exception as e:
        print(f"Router error: {e}")
        return "Billing", 0.8, "Fallback classification"

# ==========================================
# 2. AGENT FUNCTIONS
# ==========================================
def refund_agent(user_id: str, query: str, context: List[str], trace: List[str]) -> tuple[str, str]:
    """Agent for checking duplicate charges in SQLite and issuing refund"""
    trace.append(f"[Refund Agent] Querying SQLite database for duplicate transactions for user '{user_id}'...")
    
    conn = get_db_connection()
    duplicates = check_duplicate_transactions(conn, user_id)
    conn.close()

    if duplicates:
        tx = duplicates[0]
        mark_transaction_refunded(tx['id'])
        trace.append(f"[Refund Agent] Found duplicate charge: ID {tx['id']} Amount ${tx['amount']}. Status updated to 'Refunded'.")
        msg = "We detected a duplicate charge and initiated a refund."
        response_text = f"Hello! {msg} A full refund of ${tx['amount']:.2f} for '{tx['description']}' (Ref ID: {tx['id']}) has been credited back to your payment account."
        return response_text, msg
    else:
        trace.append("[Refund Agent] No duplicate transaction found in SQLite ledger.")
        msg = "No duplicate charge found."
        response_text = f"{msg} We verified your account records and found no identical duplicate charges. Please reach out if you have a specific invoice ID."
        return response_text, msg

def billing_agent(user_id: str, query: str, context: List[str], trace: List[str]) -> str:
    """Agent for handling general billing and invoice questions"""
    trace.append(f"[Billing Agent] Processing billing query for user '{user_id}' using RAG context...")
    rag_str = "\n".join(context)
    if ai:
        prompt = f"Answer this billing query accurately using the FAQ context:\nQuery: {query}\n\nContext:\n{rag_str}"
        res = ai.models.generate_content(model="gemini-3.6-flash", contents=prompt)
        return res.text
    return f"Your billing request has been processed. Summary based on policy:\n{rag_str}"

def technical_agent(user_id: str, query: str, context: List[str], trace: List[str]) -> str:
    """Agent for handling technical troubleshooting and API questions"""
    trace.append(f"[Tech Agent] Searching technical FAQ knowledge base for troubleshooting steps...")
    rag_str = "\n".join(context)
    if ai:
        prompt = f"Provide clear, step-by-step technical support for this issue using the FAQ context:\nQuery: {query}\n\nContext:\n{rag_str}"
        res = ai.models.generate_content(model="gemini-3.6-flash", contents=prompt)
        return res.text
    return f"Technical Support Solution:\n{rag_str}"

# ==========================================
# 3. ENDPOINTS
# ==========================================
@app.post("/chat", response_model=ChatResponse)
def chat_endpoint(request: ChatRequest):
    ticket_id = f"TCK-2026-{uuid.uuid4().hex[:4].upper()}"
    trace = [f"[System] Request received for user '{request.user_id}'. Ticket ID: {ticket_id}"]

    # Step 1: Classification Router
    category, confidence, reasoning = router_agent(request.message)
    trace.append(f"[Router Agent] Categorized as '{category}' ({confidence*100:.0f}% confidence). {reasoning}")

    # Step 2: Retrieve RAG Context (ChromaDB + sentence-transformers)
    trace.append(f"[RAG System] Retrieving relevant FAQ chunks from ChromaDB for category '{category}'...")
    retrieved_docs = query_rag_context(request.message, category, n_results=2)
    trace.append(f"[RAG System] Retrieved {len(retrieved_docs)} document snippet(s).")

    # Step 3: Sub-Agent Execution
    refund_status = None
    if category == "Refund":
        trace.append("[Swarm] Delegating to refund_agent()...")
        agent_name = "Refund Agent"
        response_text, refund_status = refund_agent(request.user_id, request.message, retrieved_docs, trace)
    elif category == "Billing":
        trace.append("[Swarm] Delegating to billing_agent()...")
        agent_name = "Billing Agent"
        response_text = billing_agent(request.user_id, request.message, retrieved_docs, trace)
    else:
        trace.append("[Swarm] Delegating to technical_agent()...")
        agent_name = "Technical Support Agent"
        response_text = technical_agent(request.user_id, request.message, retrieved_docs, trace)

    return ChatResponse(
        ticket_id=ticket_id,
        category=category,
        confidence=confidence,
        agent_name=agent_name,
        response=response_text,
        refund_status=refund_status,
        retrieved_context=retrieved_docs,
        execution_trace=trace
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
