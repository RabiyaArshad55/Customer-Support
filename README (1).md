# 🎧 AI Customer Support Agent

**An intelligent, multi-agent AI system that delivers 24/7 automated customer support — powered by LLMs, RAG, and a modular agent architecture.**

AI Customer Support Agent goes beyond a simple chatbot. It orchestrates multiple specialized AI agents to handle authentication, order management, and knowledge-based query resolution — all backed by a Retrieval-Augmented Generation pipeline that keeps responses accurate and grounded in your business's real data.

<p align="center">
  <img src="https://img.shields.io/badge/React-Frontend-61DAFB?logo=react&logoColor=white&style=for-the-badge" alt="React" />
  <img src="https://img.shields.io/badge/FastAPI-Backend-009688?logo=fastapi&logoColor=white&style=for-the-badge" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Python-3.10+-3776AB?logo=python&logoColor=white&style=for-the-badge" alt="Python" />
  <img src="https://img.shields.io/badge/LangChain-Agents-1C3C3C?style=for-the-badge" alt="LangChain" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/ChromaDB-VectorStore-FF6B6B?style=for-the-badge" alt="ChromaDB" />
  <img src="https://img.shields.io/badge/SQLite-Database-003B57?logo=sqlite&logoColor=white&style=for-the-badge" alt="SQLite" />
  <img src="https://img.shields.io/badge/LLM-RAG%20Powered-4285F4?style=for-the-badge" alt="LLM" />
  <img src="https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge" alt="License" />
</p>

---

## 📖 Project Overview

**AI Customer Support Agent** is a production-style, multi-agent customer service platform built to automate the kind of work that traditionally requires a human support team — answering FAQs, tracking orders, verifying customer identity, and resolving business queries — around the clock.

Rather than relying on a single monolithic chatbot, the system uses a **team of specialized AI agents**, each responsible for a distinct task domain (authentication, order handling, knowledge retrieval, general conversation). A central orchestration layer routes each customer message to the right agent, and a **RAG pipeline** ensures that knowledge-based answers are grounded in real documentation rather than the LLM's general assumptions.

The result is a support system that is:
- 🕐 Available 24/7
- 🎯 Context-aware across a conversation
- 📚 Grounded in your actual knowledge base
- 🧩 Modular and easy to extend with new agents

---

## ✨ Key Features

- 🤖 **Multi-agent AI architecture** — specialized agents for support, orders, and authentication
- 💬 **LLM-powered conversational assistant** with natural, context-aware dialogue
- 🔎 **Retrieval-Augmented Generation (RAG) pipeline** for accurate, document-grounded answers
- 📚 **Document-based knowledge retrieval** from a company knowledge base
- 🧠 **ChromaDB vector database integration** for semantic search over documents
- 🗄️ **SQLite database** for user authentication and order records
- 🔐 **Customer login/authentication system**
- 📦 **Order tracking and management** via a dedicated agent
- 🧵 **Context-aware responses** that maintain conversation history
- 🧩 **Modular agent architecture** — easily add or swap agents
- 🌐 **API-based backend** built on FastAPI
- 🖥️ **Interactive chat interface** for real-time customer conversations

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    U[👤 Customer] -->|Chat Message| FE[Frontend - React Chat Interface]
    FE -->|REST API Request| API[FastAPI Backend]

    API --> ORCH[🧭 Agent Orchestrator]

    ORCH --> AGT1[🔐 Authentication Agent]
    ORCH --> AGT2[📦 Order Management Agent]
    ORCH --> AGT3[📚 Knowledge/Support Agent]
    ORCH --> AGT4[💬 General Conversation Agent]

    AGT1 --> DB[(SQLite - Users & Orders)]
    AGT2 --> DB

    AGT3 --> RET[LangChain Retriever]
    RET --> VDB[(ChromaDB Vector Store)]
    VDB --> EMB[Sentence Transformers - Embeddings]

    AGT3 --> LLM[🧠 Large Language Model]
    AGT4 --> LLM
    LLM --> ORCH

    ORCH -->|Final Response| API
    API -->|JSON Response| FE
    FE -->|Displayed Reply| U
```

---

## ⚙️ How the AI Agent Works

1. The customer sends a message through the **chat interface**.
2. The backend receives the request and passes it to the **Agent Orchestrator**.
3. The orchestrator analyzes the intent of the message and **routes it to the appropriate specialized agent**:
   - Login/account queries → **Authentication Agent**
   - Order status/history queries → **Order Management Agent**
   - Product/policy/FAQ queries → **Knowledge Agent (RAG-powered)**
   - General conversation → **General Agent**
4. The selected agent processes the request — querying the **SQLite database**, the **vector store**, or the **LLM** as needed.
5. The response is returned to the orchestrator, formatted, and sent back to the customer through the chat UI.
6. Conversation context is preserved across turns, so follow-up questions remain coherent.

---

## 🧩 Multi-Agent Workflow Explanation

The system's intelligence comes from dividing responsibilities across focused agents instead of one large prompt trying to do everything:

| Agent | Responsibility |
|---|---|
| **Authentication Agent** | Handles login, identity verification, and session management |
| **Order Management Agent** | Retrieves order status, history, and shipment details from the database |
| **Knowledge/Support Agent** | Uses the RAG pipeline to answer FAQs and policy/product questions |
| **General Conversation Agent** | Handles greetings, small talk, and fallback conversation |
| **Agent Orchestrator** | Classifies intent and routes each query to the correct agent |

This modular design makes it straightforward to:
- Add new agents (e.g., billing, returns, escalation) without touching existing logic
- Independently test and improve each agent's behavior
- Scale specific agents based on usage patterns

---

## 🔬 RAG Pipeline Explanation

The **Knowledge/Support Agent** relies on Retrieval-Augmented Generation to answer questions accurately using your actual support documents (FAQs, policies, manuals) instead of relying purely on the LLM's built-in knowledge.

```
Customer Query
     │
     ▼
Query Embedding (Sentence Transformers)
     │
     ▼
Similarity Search in ChromaDB
     │
     ▼
Retrieve Most Relevant Document Chunks
     │
     ▼
Inject Retrieved Context into LLM Prompt
     │
     ▼
Generate Grounded, Accurate Response
```

**Benefits of this approach:**
- ✅ Minimizes hallucinated or made-up answers
- ✅ Keeps responses aligned with your actual business documentation
- ✅ Easy to update — just refresh the knowledge base, no retraining needed
- ✅ Scales to large document sets without exceeding LLM context limits

---

## 🛠️ Technology Stack

<p>
  <img src="https://img.shields.io/badge/React.js-Frontend-61DAFB?logo=react&logoColor=white" />
  <img src="https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?logo=javascript&logoColor=black" />
  <img src="https://img.shields.io/badge/HTML5-Markup-E34F26?logo=html5&logoColor=white" />
  <img src="https://img.shields.io/badge/CSS3-Styling-1572B6?logo=css3&logoColor=white" />
</p>
<p>
  <img src="https://img.shields.io/badge/FastAPI-Backend-009688?logo=fastapi&logoColor=white" />
  <img src="https://img.shields.io/badge/Python-3.10+-3776AB?logo=python&logoColor=white" />
  <img src="https://img.shields.io/badge/REST%20API-Backend-005571?style=flat" />
</p>
<p>
  <img src="https://img.shields.io/badge/LangChain-Agent%20Framework-1C3C3C?style=flat" />
  <img src="https://img.shields.io/badge/Sentence%20Transformers-Embeddings-FFB000?style=flat" />
  <img src="https://img.shields.io/badge/ChromaDB-Vector%20Store-FF6B6B?style=flat" />
  <img src="https://img.shields.io/badge/LLM-RAG%20Powered-4285F4?style=flat" />
</p>
<p>
  <img src="https://img.shields.io/badge/SQLite-Database-003B57?logo=sqlite&logoColor=white" />
</p>

| Layer | Technologies |
|---|---|
| **Frontend** | React.js, JavaScript, HTML/CSS |
| **Backend** | FastAPI, Python, REST APIs |
| **AI / ML** | Large Language Models, RAG, LangChain, Sentence Transformers |
| **Vector Database** | ChromaDB |
| **Relational Database** | SQLite |

---

## 📁 Project Structure

```
AI-Customer-Support-Agent/
│
├── frontend/                       # React chat client
│   ├── src/
│   │   ├── components/
│   │   │   ├── ChatWindow.jsx
│   │   │   ├── MessageBubble.jsx
│   │   │   └── LoginForm.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.jsx
│   │   └── index.js
│   ├── public/
│   └── package.json
│
├── backend/                        # FastAPI application
│   ├── agents/                     # Specialized AI agents
│   │   ├── orchestrator.py
│   │   ├── auth_agent.py
│   │   ├── order_agent.py
│   │   ├── knowledge_agent.py
│   │   └── general_agent.py
│   ├── api/                        # API route definitions
│   │   ├── chat_routes.py
│   │   ├── auth_routes.py
│   │   └── order_routes.py
│   ├── rag/                        # RAG pipeline components
│   │   ├── embeddings.py
│   │   ├── retriever.py
│   │   └── vector_store.py
│   ├── models/                     # Pydantic & DB models
│   ├── database/                   # SQLite connection & schema
│   ├── utils/                      # Helper utilities
│   ├── requirements.txt
│   └── main.py                     # FastAPI entry point
│
├── knowledge_base/                 # Source documents for RAG
├── .env.example
├── README.md
└── LICENSE
```

---

## 🚀 Installation and Setup

### Prerequisites
- Node.js `>=18.x`
- Python `>=3.10`
- npm or yarn
- An LLM API key (OpenAI, Google Gemini, or your provider of choice)

### Clone the Repository
```bash
git clone https://github.com/your-username/ai-customer-support-agent.git
cd ai-customer-support-agent
```

### Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate      # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### Frontend Setup
```bash
cd frontend
npm install
```

---

## 🔑 Environment Variable Configuration

Create a `.env` file inside the `backend/` directory:

```env
# Server Configuration
PORT=8000
ENVIRONMENT=development

# Database
DATABASE_URL=sqlite:///./support_agent.db

# Authentication
SECRET_KEY=your_secret_key_here
ACCESS_TOKEN_EXPIRE_MINUTES=60

# LLM Provider
LLM_API_KEY=your_llm_api_key
LLM_MODEL=your_model_name

# Vector Store
CHROMA_DB_PATH=./chroma_store
KNOWLEDGE_BASE_PATH=./knowledge_base
```

Create a `.env` file inside the `frontend/` directory:

```env
VITE_API_BASE_URL=http://localhost:8000
```

---

## 💻 Running Frontend and Backend Locally

### Start the Backend
```bash
cd backend
uvicorn main:app --reload --port 8000
```

### Start the Frontend
```bash
cd frontend
npm run dev
```

Access the application at:
- 🌐 Frontend → `http://localhost:5173`
- 📘 API Docs (Swagger) → `http://localhost:8000/docs`

---

## 📡 API Endpoints Documentation

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/register` | Register a new customer account |
| `POST` | `/api/auth/login` | Authenticate a customer and issue a session token |
| `GET` | `/api/auth/profile` | Retrieve the logged-in customer's profile |
| `POST` | `/api/chat/message` | Send a message to the AI agent system and receive a response |
| `GET` | `/api/chat/history` | Retrieve the conversation history for a customer |
| `GET` | `/api/orders/{order_id}` | Retrieve details/status of a specific order |
| `GET` | `/api/orders` | Retrieve all orders for the logged-in customer |
| `POST` | `/api/knowledge/upload` | Upload a new document to the knowledge base for RAG indexing |

> All authenticated endpoints require a Bearer token in the `Authorization` header.

---

## 💬 Example User Queries and AI Responses

**Query:** "What is your return policy?"
**Agent Used:** Knowledge/Support Agent (RAG)
**Response:** "Our return policy allows returns within 30 days of delivery, provided the item is unused and in its original packaging. Would you like me to start a return request for a specific order?"

---

**Query:** "Where is my order #10234?"
**Agent Used:** Order Management Agent
**Response:** "Order #10234 was shipped on July 24th and is currently in transit. Estimated delivery is July 29th."

---

**Query:** "I forgot my password."
**Agent Used:** Authentication Agent
**Response:** "No problem — I've sent a password reset link to your registered email address. Please check your inbox."

---

**Query:** "Hi, how are you?"
**Agent Used:** General Conversation Agent
**Response:** "I'm doing great, thanks for asking! How can I help you with your account or order today?"

---

## 📸 Screenshots

> _Add screenshots or GIFs of the application here to showcase the UI and chat experience._

| Chat Interface | Login Page | Order Tracking |
|---|---|---|
| _placeholder_ | _placeholder_ | _placeholder_ |

---

## ☁️ Deployment Guide

### Frontend Deployment (Netlify / Vercel)
1. Push your repository to GitHub.
2. Connect the repo to **Netlify** or **Vercel**.
3. Set build command: `npm run build`
4. Set output directory: `dist` or `build` (depending on your setup)
5. Add the environment variable `VITE_API_BASE_URL` pointing to your deployed backend.

### Backend Deployment Options
- **Render** — deploy the FastAPI app as a Python web service
- **Railway** — quick deployment with managed database support
- **AWS EC2 / Azure App Service** — full control over infrastructure
- **Docker** — containerize the backend for consistent, portable deployments

Example production start command:
```bash
uvicorn main:app --host 0.0.0.0 --port $PORT
```

---

## 🔮 Future Improvements

- 🗣️ Voice-based customer support integration
- 🌍 Multi-language support for global customers
- 📊 Analytics dashboard for support ticket trends
- 🔁 Human handoff/escalation agent for complex cases
- 🔗 Integration with CRM platforms (e.g., Zendesk, Salesforce)
- 📱 Dedicated mobile application

---

## 🤝 Contributing Guidelines

Contributions are welcome and appreciated!

1. Fork the repository
2. Create a new feature branch
   ```bash
   git checkout -b feature/your-feature-name
   ```
3. Commit your changes with clear messages
   ```bash
   git commit -m "Add: description of your change"
   ```
4. Push to your branch
   ```bash
   git push origin feature/your-feature-name
   ```
5. Open a Pull Request describing your changes

Please follow existing code style and include comments/documentation for new agents or endpoints.

---

## 📄 License

This project is licensed under the **MIT License**. See the [LICENSE](./LICENSE) file for full details.

---

## 👤 Author

**Your Name**
AI/Full-Stack Developer

- 🌐 Portfolio: [yourportfolio.com](https://yourportfolio.com)
- 💼 LinkedIn: [linkedin.com/in/yourprofile](https://linkedin.com/in/yourprofile)
- 🐙 GitHub: [@your-username](https://github.com/your-username)
- 📧 Email: your.email@example.com

---

<p align="center">Built with 🤖 multi-agent AI, 🔎 RAG, and a lot of ☕ — reimagining customer support for the AI era.</p>
