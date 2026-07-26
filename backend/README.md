# AI Customer Support System (Multi-Agent Simulation)

This repository contains a full-stack AI Customer Support System powered by a Multi-Agent architecture with a Gemini Router, SQLite database check, and ChromaDB RAG (Retrieval Augmented Generation) vector retrieval using `sentence-transformers` (`all-MiniLM-L6-v2`).

---

## 🚀 How to Run Locally

### Prerequisites
- Python 3.10+
- Node.js 18+ (for frontend)
- Google Gemini API Key (Free Tier from Google AI Studio)

---

### Step 1: Run Python FastAPI Backend

1. Navigate to the backend folder:
   ```bash
   cd backend
   ```

2. Create a virtual environment and activate it:
   ```bash
   python -m venv venv
   # On macOS/Linux:
   source venv/bin/activate
   # On Windows:
   venv\Scripts\activate
   ```

3. Install required Python packages:
   ```bash
   pip install -r requirements.txt
   ```

4. Set your Gemini API Key environment variable:
   ```bash
   # On macOS/Linux:
   export GEMINI_API_KEY="your-gemini-api-key"
   # On Windows (Command Prompt):
   set GEMINI_API_KEY=your-gemini-api-key
   # On Windows (PowerShell):
   $env:GEMINI_API_KEY="your-gemini-api-key"
   ```

5. Start the FastAPI server with Uvicorn:
   ```bash
   python main.py
   ```
   The backend API will run at `http://localhost:8000`. Documentation will be available at `http://localhost:8000/docs`.

---

### Step 2: Test the Endpoint (`POST /chat`)

You can test duplicate refund detection using cURL:
```bash
curl -X POST "http://localhost:8000/chat" \
     -H "Content-Type: application/json" \
     -d '{
           "user_id": "usr_john",
           "message": "I was charged twice for my subscription"
         }'
```

**Expected Response**:
- **Category**: `Refund`
- **Agent**: `Refund Agent`
- **Refund Status**: `"We detected a duplicate charge and initiated a refund."`

---

### Step 3: Run React Frontend

In a separate terminal tab at project root:
```bash
npm install
npm run dev
```
Open `http://localhost:3000` in your browser.
