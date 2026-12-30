# SanMediK 🩺
### AI-Powered Medical Report Intelligence Platform

SanMediK is an AI-powered medical report assistant that helps users understand their medical PDF reports through natural language questions and context-grounded answers.
It uses Retrieval-Augmented Generation (RAG) to retrieve relevant information from uploaded reports and generate easy-to-understand responses with page-level source references.
## Features
- **PDF Report Upload:** Upload and process medical reports in PDF format.
- **Automated Document Processing:** Extract text, split documents into chunks, and generate embeddings.
- **Hybrid Retrieval:** Combines dense vector search and BM25 keyword retrieval using Reciprocal Rank Fusion (RRF).
- **AI-Powered Question Answering:** Ask questions about your uploaded report using Google Gemini.
- **Context-Grounded Responses:** Answers are generated using retrieved report content.
- **Page-Level Citations:** Responses include source page references to help users verify information.
- **Natural Language Explanations:** Simplifies medical terminology into understandable language.
- **Interactive Web Interface:** Upload reports and interact with the AI through a dedicated frontend.

## Tech Stack

| Component | Technology |
|---|---|
| Backend | Python, FastAPI |
| Frontend | HTML, CSS, JavaScript |
| Document Processing | PyPDF |
| Text Chunking | LangChain Text Splitters |
| Embeddings | Google Gemini Embeddings |
| Vector Store | LangChain InMemoryVectorStore |
| Keyword Retrieval | BM25 |
| Hybrid Search | Reciprocal Rank Fusion |
| Language Model | Google Gemini 2.5 Flash |
| Environment Management | Python dotenv |

## Project Structure
```text
SanMediK/
├── backend/
│   ├── backend.py
│   ├── rag_pipeline.py
│   ├── requirements.txt
│   └── uploads/
│
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── script.js
│
├── .env
├── .gitignore
└── README.md
```

## Installation & Setup

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/SanMediK.git
cd SanMediK
```
### 2. Create a virtual environment

```bash
python -m venv venv
```
Activate it:
**Windows**
```bash
venv\Scripts\activate
```
**Linux / macOS**
```bash
source venv/bin/activate
```

### 3. Install dependencies

```bash
pip install -r backend/requirements.txt
```

### 4. Configure environment variables

Create a `.env` file inside the backend directory:

```env
GOOGLE_API_KEY=your_google_api_key
```
Get your API key from Google AI Studio:
https://aistudio.google.com/apikey

### 5. Start the backend

```bash
cd backend
uvicorn backend:app --reload
```
Backend URL:
http://127.0.0.1:8000
Interactive API documentation:
http://127.0.0.1:8000/docs

### 6. Run the frontend

Open the frontend folder in VS Code and launch `index.html` using Live Server.
Make sure the frontend API configuration points to your running backend.

## How It Works

1. The user uploads a medical PDF report.
2. The backend extracts the document content and page metadata.
3. The extracted content is split into overlapping text chunks.
4. Gemini embeddings are generated for semantic search.
5. BM25 retrieves relevant information using keyword matching.
6. Dense and keyword results are combined using Reciprocal Rank Fusion.
7. Relevant report context is passed to Gemini.
8. The model generates a natural language answer grounded in the report.
9. The response includes source page references.

## Medical Safety
SanMediK is designed to help users understand the information contained in their medical reports.
- It is not a medical diagnostic system.
- It does not replace professional medical advice.
- It should not be used to prescribe medication or treatment.
- Users should consult qualified healthcare professionals regarding abnormal results or medical concerns.

## Current Limitations
- Report sessions are currently maintained in application memory.
- Uploaded reports and vector indexes are not yet persistent across backend restarts.
- Authentication and multi-user access control are not implemented.
- Retrieval quality and citation accuracy are still being evaluated and improved.
- Production-grade privacy and security protections are still under development.

## Future Improvements
- Persistent document and vector storage
- Improved retrieval and reranking
- Better answer quality and citation accuracy
- Automated RAG evaluation
- User authentication and report management
- Logging, monitoring, and error tracking
- Cloud deployment and continuous integration
- Improved document processing and response latency

## Developer
**Sanjay Nagda**

Aspiring AI/ML Engineer | Building practical AI systems with Python, Machine Learning, and Generative AI.

GitHub: https://github.com/sanjayvasisst

*SanMediK is an evolving AI project focused on making medical reports easier to understand through intelligent document retrieval and natural language interaction.*
