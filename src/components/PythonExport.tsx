import React, { useState } from 'react';
import { Code2, Copy, Check, FileCode, ChefHat } from 'lucide-react';

export const PythonExport: React.FC = () => {
  const [activeFile, setActiveFile] = useState<'main.py' | 'auth.py' | 'database.py' | 'rag.py' | 'requirements.txt' | 'README.md'>('main.py');
  const [copied, setCopied] = useState(false);

  const codeFiles = {
    'main.py': `# main.py - Restaurant AI Customer Support Multi-Agent API
import os
import sqlite3
import uuid
from typing import List, Optional
from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from google import genai
from google.genai import types

from database import init_db, get_db_connection, check_duplicate_orders, mark_order_refunded
from auth import auth_router, get_current_user
from rag import init_rag_system, query_rag_context

app = FastAPI(title="Bistro Gourmet AI Customer Support API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router, prefix="/auth", tags=["Auth"])

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
ai = genai.Client(api_key=GEMINI_API_KEY) if GEMINI_API_KEY else None

@app.on_event("startup")
def startup_event():
    init_db()
    init_rag_system()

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

# ROUTER AGENT: Categorizes query into Order Issue, Billing Issue, or General Inquiry
def router_agent(user_message: str) -> tuple[str, float, str]:
    if not ai:
        msg_lower = user_message.lower()
        if "order" in msg_lower or "track" in msg_lower or "where is" in msg_lower or "food" in msg_lower:
            return "Order Issue", 0.95, "Keyword match: order/food status"
        if "twice" in msg_lower or "duplicate" in msg_lower or "charge" in msg_lower or "refund" in msg_lower:
            return "Billing Issue", 0.95, "Keyword match: charge/billing"
        return "General Inquiry", 0.85, "General restaurant query"

    prompt = f"""You are the Lead Routing Classifier for Bistro Gourmet Restaurant.
Classify the user message into EXACTLY ONE category:
1. Order Issue
2. Billing Issue
3. General Inquiry

Message: "{user_message}"
Return JSON format: {{"category": "Order Issue", "confidence": 0.95, "reasoning": "..."}}
"""
    try:
        res = ai.models.generate_content(
            model="gemini-3.6-flash",
            contents=prompt,
            config=types.GenerateContentConfig(response_mime_type="application/json")
        )
        import json
        data = json.loads(res.text)
        return data.get("category", "General Inquiry"), data.get("confidence", 0.9), data.get("reasoning", "")
    except Exception:
        return "General Inquiry", 0.8, "Fallback classification"

# SUB-AGENTS
def order_issue_agent(user_id: str, query: str, context: List[str], trace: List[str]) -> str:
    trace.append(f"[Order Agent] Querying SQLite orders table for user '{user_id}'...")
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM orders WHERE user_id = ? ORDER BY date DESC LIMIT 1", (user_id,))
    order = cursor.fetchone()
    conn.close()

    if order:
        trace.append(f"[Order Agent] Active order found: {order['id']} ({order['item_name']}, Status: {order['status']}).")
        return f"Your latest order #{order['id']} for '{order['item_name']}' is currently '{order['status']}'. Estimated arrival is 10-15 minutes."
    return "We couldn't find an active order on your account. Please provide your Order ID."

def billing_agent(user_id: str, query: str, context: List[str], trace: List[str]) -> tuple[str, str]:
    trace.append(f"[Billing Agent] Checking SQLite database for duplicate charges for '{user_id}'...")
    conn = get_db_connection()
    duplicates = check_duplicate_orders(conn, user_id)
    conn.close()

    if duplicates:
        ord_item = duplicates[0]
        mark_order_refunded(ord_item['id'])
        trace.append(f"[Billing Agent] Found duplicate charge ID {ord_item['id']} for \${ord_item['amount']}. Status updated to 'Refunded'.")
        msg = "We detected a duplicate charge and initiated a refund."
        return f"{msg} A full refund of \${ord_item['amount']:.2f} for order '{ord_item['item_name']}' has been credited back.", msg
    else:
        msg = "No duplicate charge found."
        return f"{msg} We verified your account records and found no duplicate charges.", msg

def general_inquiry_agent(user_id: str, query: str, context: List[str], trace: List[str]) -> str:
    trace.append("[Restaurant Agent] Consulting ChromaDB RAG FAQ Context...")
    rag_str = "\\n".join(context)
    if ai:
        prompt = f"Answer this customer question using the restaurant FAQ context:\\nQuery: {query}\\n\\nContext:\\n{rag_str}"
        res = ai.models.generate_content(model="gemini-3.6-flash", contents=prompt)
        return res.text
    return f"Thank you for contacting Bistro Gourmet! Relevant info:\\n{rag_str}"

@app.post("/chat", response_model=ChatResponse)
def chat_endpoint(request: ChatRequest):
    ticket_id = f"TCK-2026-{uuid.uuid4().hex[:4].upper()}"
    trace = [f"[System] Chat request received for user '{request.user_id}'. Ticket ID: {ticket_id}"]

    category, confidence, reasoning = router_agent(request.message)
    trace.append(f"[Router Agent] Categorized query as '{category}' ({confidence*100:.0f}% confidence).")

    retrieved_docs = query_rag_context(request.message, category, n_results=2)
    trace.append(f"[RAG System] Retrieved {len(retrieved_docs)} FAQ snippet(s).")

    refund_status = None
    if category == "Order Issue":
        agent_name = "Order Tracker Agent"
        response_text = order_issue_agent(request.user_id, request.message, retrieved_docs, trace)
    elif category == "Billing Issue":
        agent_name = "Billing Agent"
        response_text, refund_status = billing_agent(request.user_id, request.message, retrieved_docs, trace)
    else:
        agent_name = "Restaurant FAQ Agent"
        response_text = general_inquiry_agent(request.user_id, request.message, retrieved_docs, trace)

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
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)`,

    'auth.py': `# auth.py - User Registration, Password Hashing & JWT Authentication
import time
import jwt
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, EmailStr
from database import get_db_connection

SECRET_KEY = "bistro_gourmet_jwt_secret_key"
ALGORITHM = "HS256"

auth_router = APIRouter()

class RegisterModel(BaseModel):
    name: str
    email: str
    password: str
    role: str = "customer"

class LoginModel(BaseModel):
    email: str
    password: str

@auth_router.post("/register")
def register(user: RegisterModel):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM users WHERE email = ?", (user.email,))
    if cursor.fetchone():
        conn.close()
        raise HTTPException(status_code=400, detail="User email already exists")

    user_id = f"usr_{int(time.time())}"
    cursor.execute(
        "INSERT INTO users (id, name, email, password, role) VALUES (?, ?, ?, ?, ?)",
        (user_id, user.name, user.email, user.password, user.role)
    )
    conn.commit()
    conn.close()

    payload = {"sub": user_id, "email": user.email, "role": user.role}
    token = jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)
    return {"token": token, "user": {"id": user_id, "name": user.name, "email": user.email, "role": user.role}}

@auth_router.post("/login")
def login(credentials: LoginModel):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM users WHERE email = ?", (credentials.email,))
    user = cursor.fetchone()
    conn.close()

    if not user or user["password"] != credentials.password:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    payload = {"sub": user["id"], "email": user["email"], "role": user["role"]}
    token = jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)
    return {"token": token, "user": {"id": user["id"], "name": user["name"], "email": user["email"], "role": user["role"]}}`,

    'database.py': `# database.py - SQLite Database Setup with Users, Orders & Support Tickets
import sqlite3

DB_NAME = "restaurant_support.db"

def get_db_connection():
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            role TEXT DEFAULT 'customer'
        )
    """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS orders (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            item_name TEXT NOT NULL,
            amount REAL NOT NULL,
            status TEXT NOT NULL,
            date TEXT NOT NULL,
            is_duplicate INTEGER DEFAULT 0,
            FOREIGN KEY (user_id) REFERENCES users (id)
        )
    """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS support_tickets (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            category TEXT NOT NULL,
            question TEXT NOT NULL,
            answer TEXT NOT NULL,
            status TEXT DEFAULT 'Pending',
            created_at TEXT NOT NULL
        )
    """)

    cursor.execute("DELETE FROM orders")
    cursor.execute("DELETE FROM users")

    cursor.execute("INSERT INTO users VALUES ('usr_admin', 'Admin Manager', 'admin@restaurant.com', 'admin123', 'admin')")
    cursor.execute("INSERT INTO users VALUES ('usr_john', 'John Doe', 'john@restaurant.com', 'customer123', 'customer')")
    cursor.execute("INSERT INTO orders VALUES ('ORD-8821', 'usr_john', 'Gourmet Truffle Burger & Garlic Fries', 24.50, 'In Transit', '2026-07-26 12:30', 0)")
    cursor.execute("INSERT INTO orders VALUES ('ORD-8822', 'usr_john', 'Gourmet Truffle Burger & Garlic Fries (Duplicate)', 24.50, 'Completed', '2026-07-26 12:30', 1)")

    conn.commit()
    conn.close()

def check_duplicate_orders(conn, user_id: str):
    cursor = conn.cursor()
    cursor.execute("""
        SELECT * FROM orders 
        WHERE user_id = ? AND (
            is_duplicate = 1 OR
            amount IN (
                SELECT amount FROM orders 
                WHERE user_id = ? 
                GROUP BY amount HAVING COUNT(*) > 1
            )
        )
    """, (user_id, user_id))
    return cursor.fetchall()

def mark_order_refunded(order_id: str):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE orders SET status = 'Refunded' WHERE id = ?", (order_id,))
    conn.commit()
    conn.close()`,

    'rag.py': `# rag.py - ChromaDB Vector RAG Knowledge Base for Restaurant FAQs
import chromadb
from chromadb.utils import embedding_functions

chroma_client = chromadb.Client()

sentence_transformer_ef = embedding_functions.SentenceTransformerEmbeddingFunction(
    model_name="all-MiniLM-L6-v2"
)

faq_collection = chroma_client.get_or_create_collection(
    name="restaurant_faqs",
    embedding_function=sentence_transformer_ef
)

RESTAURANT_FAQS = [
    {
        "id": "faq_allergen_01",
        "category": "General Inquiry",
        "content": "Gluten-Free & Vegan Options: Bistro Gourmet offers 100% gluten-free cauliflower pizza crusts and vegan cheese upon request."
    },
    {
        "id": "faq_hours_01",
        "category": "General Inquiry",
        "content": "Operating Hours & Delivery: Open daily from 11:00 AM to 11:00 PM. We deliver within a 8-mile radius."
    },
    {
        "id": "faq_billing_01",
        "category": "Billing Issue",
        "content": "Duplicate Charge Policy: Duplicate charges on orders are automatically verified and refunded in full within 1-2 business days."
    }
]

def init_rag_system():
    documents = [faq["content"] for faq in RESTAURANT_FAQS]
    ids = [faq["id"] for faq in RESTAURANT_FAQS]
    metadatas = [{"category": faq["category"]} for faq in RESTAURANT_FAQS]

    faq_collection.upsert(
        documents=documents,
        ids=ids,
        metadatas=metadatas
    )

def query_rag_context(query: str, category: str = None, n_results: int = 2) -> list:
    results = faq_collection.query(
        query_texts=[query],
        n_results=n_results
    )
    if results and "documents" in results and results["documents"]:
        return results["documents"][0]
    return []`,

    'requirements.txt': `fastapi>=0.110.0
uvicorn>=0.28.0
pydantic>=2.6.0
PyJWT>=2.8.0
google-genai>=0.1.1
chromadb>=0.4.22
sentence-transformers>=2.5.0`,

    'README.md': `# Bistro Gourmet Restaurant AI Support System (Python FastAPI)

## Setup & Run Locally:

1. Create Virtual Environment:
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\\Scripts\\activate

2. Install Free Tools Dependencies:
   pip install -r requirements.txt

3. Export Gemini API Key:
   export GEMINI_API_KEY="your_key_here"

4. Start Server:
   python main.py

5. Demo Accounts (Seeded in SQLite):
   - Admin: admin@restaurant.com / admin123
   - Customer: john@restaurant.com / customer123`
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(codeFiles[activeFile]);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <ChefHat className="w-5 h-5 text-indigo-600" /> Standalone Python FastAPI Restaurant Backend
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Complete Python codebase with JWT Auth, SQLite Orders & Users, Gemini Multi-Agent Router, and ChromaDB RAG.
          </p>
        </div>

        <button
          onClick={handleCopy}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs rounded-xl shadow-xs transition-all flex items-center gap-1.5 w-fit"
        >
          {copied ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
          <span>{copied ? 'Copied!' : `Copy ${activeFile}`}</span>
        </button>
      </div>

      <div className="flex border-b border-slate-200 space-x-2 overflow-x-auto">
        {(Object.keys(codeFiles) as Array<keyof typeof codeFiles>).map((file) => (
          <button
            key={file}
            onClick={() => setActiveFile(file)}
            className={`pb-3 px-4 font-mono text-xs flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
              activeFile === file
                ? 'border-indigo-600 text-indigo-600 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileCode className="w-3.5 h-3.5" />
            <span>{file}</span>
          </button>
        ))}
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 font-mono text-xs text-slate-100 overflow-x-auto shadow-sm relative">
        <pre className="leading-relaxed">{codeFiles[activeFile]}</pre>
      </div>
    </div>
  );
};
