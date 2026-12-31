
import os
import uuid
import shutil

from pathlib import Path

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from rag_pipeline import MedicalRAG


app = FastAPI(
    title="SanMediK",
    description="Medical Report Intelligence Platform",
    version="2.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://sanmedik-frontend.vercel.app",
        "http://127.0.0.1:5500",
        "http://localhost:5500",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

# Temporary in-memory report registry
reports = {}


class QuestionRequest(BaseModel):
    report_id: str
    question: str


@app.get("/")
def home():

    return {
        "message": "SanMediK AI is running",
        "status": "active"
    }


@app.get("/health")
def health_check():

    return {
        "status": "healthy"
    }


# Upload medical PDF
@app.post("/upload")
async def upload_report(file: UploadFile = File(...)):

    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are supported"
        )

    report_id = str(uuid.uuid4())

    pdf_path = UPLOAD_DIR / f"{report_id}.pdf"

    try:

        with pdf_path.open("wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        # Initialize RAG for uploaded document
        rag = MedicalRAG(str(pdf_path))

        reports[report_id] = {
            "rag": rag,
            "filename": file.filename,
            "path": str(pdf_path)
        }

        return {
            "report_id": report_id,
            "filename": file.filename,
            "pages": len(rag.pages),
            "status": "processed",
            "message": "Medical report uploaded and indexed successfully"
        }

    except Exception as e:

        if pdf_path.exists():
            pdf_path.unlink()

        raise HTTPException(
            status_code=500,
            detail=f"Report processing failed: {str(e)}"
        )

    finally:
        await file.close()


# Ask question from uploaded PDF
@app.post("/ask")
def ask_report(request: QuestionRequest):

    if request.report_id not in reports:
        raise HTTPException(
            status_code=404,
            detail="Report not found. Please upload your report first."
        )

    if not request.question.strip():
        raise HTTPException(
            status_code=400,
            detail="Question cannot be empty"
        )

    try:

        rag = reports[request.report_id]["rag"]

        result = rag.ask_question(request.question)

        return {
            "question": request.question,
            "answer": result["answer"],
            "source_pages": result["source_pages"]
        }

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )


# Delete uploaded report
@app.delete("/report/{report_id}")
def delete_report(report_id: str):

    if report_id not in reports:
        raise HTTPException(
            status_code=404,
            detail="Report not found"
        )

    report_path = reports[report_id]["path"]

    del reports[report_id]

    if os.path.exists(report_path):
        os.remove(report_path)

    return {
        "message": "Report deleted successfully"
    }
 