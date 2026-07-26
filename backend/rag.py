# rag.py - ChromaDB + sentence-transformers (all-MiniLM-L6-v2)
import chromadb
from chromadb.utils import embedding_functions

# Initialize ChromaDB client in-memory
chroma_client = chromadb.Client()

# Load free sentence-transformers embedding model (all-MiniLM-L6-v2)
sentence_transformer_ef = embedding_functions.SentenceTransformerEmbeddingFunction(
    model_name="all-MiniLM-L6-v2"
)

# Create Chroma collection
faq_collection = chroma_client.get_or_create_collection(
    name="support_faqs",
    embedding_function=sentence_transformer_ef
)

# Sample FAQ Knowledge Base
SAMPLE_FAQS = [
    {
        "id": "faq_refund_01",
        "category": "Refund",
        "content": "Duplicate Charges Policy: If a double charge or duplicate transaction occurs on your billing statement, our system automatically verifies transactions and issues an immediate 100% refund."
    },
    {
        "id": "faq_refund_02",
        "category": "Refund",
        "content": "30-Day Money Back Guarantee: Eligible customers can request a full refund within 30 days of subscription purchase."
    },
    {
        "id": "faq_billing_01",
        "category": "Billing",
        "content": "Invoices & Payment Methods: Tax invoices can be downloaded in PDF format under Billing -> Invoices. We accept Visa, Mastercard, PayPal."
    },
    {
        "id": "faq_tech_01",
        "category": "Technical Support",
        "content": "API Keys and Rate Limits: Bearer tokens are required for API requests. Rate limits are 60 req/min for Free tier, 10,000 req/min for Enterprise."
    },
    {
        "id": "faq_tech_02",
        "category": "Technical Support",
        "content": "Password Reset and 2FA: Reset passwords via the account recovery page or configure 2FA using Google Authenticator."
    }
]

def init_rag_system():
    # Insert documents into ChromaDB
    documents = [faq["content"] for faq in SAMPLE_FAQS]
    ids = [faq["id"] for faq in SAMPLE_FAQS]
    metadatas = [{"category": faq["category"]} for faq in SAMPLE_FAQS]

    faq_collection.upsert(
        documents=documents,
        ids=ids,
        metadatas=metadatas
    )
    print("ChromaDB vector store initialized with sentence-transformers (all-MiniLM-L6-v2).")

def query_rag_context(query: str, category: str = None, n_results: int = 2) -> list:
    where_clause = {"category": category} if category else None
    
    results = faq_collection.query(
        query_texts=[query],
        n_results=n_results,
        where=where_clause
    )
    
    if results and "documents" in results and results["documents"]:
        return results["documents"][0]
    return []
