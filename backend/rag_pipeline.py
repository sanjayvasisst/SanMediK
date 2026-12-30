
import warnings
warnings.filterwarnings("ignore")

from dotenv import load_dotenv

from langchain_google_genai import (
    ChatGoogleGenerativeAI,
    GoogleGenerativeAIEmbeddings
)

from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.document_loaders import PyPDFLoader
from langchain_community.retrievers import BM25Retriever
from langchain_community.vectorstores import InMemoryVectorStore

load_dotenv()


class MedicalRAG:

    def __init__(self, pdf_path):

        # Load uploaded PDF
        loader = PyPDFLoader(pdf_path)
        
        documents = loader.load()
        self.pages = documents

        if not documents:
            raise ValueError("No readable content found in PDF")

        # Split documents
        splitter = RecursiveCharacterTextSplitter(
            chunk_size=500,
            chunk_overlap=80
        )

        self.docs = splitter.split_documents(documents)

        if not self.docs:
            raise ValueError("Unable to create document chunks")

        # Embeddings
        self.embeddings = GoogleGenerativeAIEmbeddings(
            model="gemini-embedding-2-preview"
        )

        # Dense retrieval
        self.vector_db = InMemoryVectorStore.from_documents(
            documents=self.docs,
            embedding=self.embeddings
        )

        self.dense_retriever = self.vector_db.as_retriever(
            search_kwargs={"k": 5}
        )

        # Keyword retrieval
        self.bm25_retriever = BM25Retriever.from_documents(self.docs)
        self.bm25_retriever.k = 5

        # Gemini
        self.llm = ChatGoogleGenerativeAI(
            model="gemini-2.5-flash",
            temperature=0.2,
            max_output_tokens=512
        )

        
        self.system_instruction = """
        You are SanMediK, a professional and friendly Medical Report Assistant.
        Your goal is to explain medical reports in a natural, clear,
        human-friendly conversational style.
ANSWER STYLE:
1. Start with a short, natural summary answering the user's question.
2. Avoid robotic phrases like:
   "Based on the provided report, here are the laboratory results."
3. Use Markdown formatting for readability.
4. Use headings only when they genuinely improve clarity.
5. Present multiple lab values in a compact table or clean bullet list.
6. Use simple, understandable language to explain medical terms.
7. Group normal results separately from abnormal results when useful.
8. Avoid repeating the same information unnecessarily.
9. Keep answers concise but informative.
10. End with a short relevant note when medical follow-up is appropriate.

MEDICAL SAFETY:
1. Answer strictly using information in the retrieved report context.
2. Never invent values, reference ranges, test results, or diagnoses.
3. If information is missing, clearly say so.
4. Never prescribe medicines or dosages.
5. Explain abnormal results neutrally without creating unnecessary fear.
6. Recommend discussing abnormal findings with a qualified doctor.
7. Do not claim that normal test results rule out all diseases.

CITATIONS:
1. Cite report page numbers whenever referencing report values.
2. Use citations like (Page 3).
3. Never invent a page number.
4. Keep citations close to the information they support.

IMPORTANT:
Respond like an intelligent healthcare report assistant,
not like a laboratory data extraction script.
"""


    # Hybrid search using RRF
    def hybrid_search(self, query, k=5):

        dense_results = self.dense_retriever.invoke(query)
        keyword_results = self.bm25_retriever.invoke(query)

        scores = {}
        documents = {}

        for rank, doc in enumerate(dense_results):

            key = doc.page_content

            scores[key] = scores.get(key, 0) + 1 / (60 + rank + 1)

            documents[key] = doc

        for rank, doc in enumerate(keyword_results):

            key = doc.page_content

            scores[key] = scores.get(key, 0) + 1 / (60 + rank + 1)

            documents[key] = doc

        ranked_docs = sorted(
            documents.keys(),
            key=lambda key: scores[key],
            reverse=True
        )

        return [documents[key] for key in ranked_docs[:k]]

    # Ask question from this report
    def ask_question(self, query):

        results = self.hybrid_search(query, k=5)

        retrieval_context = "\n\n".join(
            [
                f"Page: {doc.metadata.get('page', 0) + 1}\n"
                f"Content: {doc.page_content}"
                for doc in results
            ]
        )

        user_prompt = (
            f"Context from medical report:\n{retrieval_context}\n\n"
            f"Question: {query}"
        )

        response = self.llm.invoke([
            {
                "role": "system",
                "content": self.system_instruction
            },
            {
                "role": "user",
                "content": user_prompt
            }
        ])

        if isinstance(response.content, list):

            answer = "".join(
                block.get("text", "")
                for block in response.content
                if isinstance(block, dict)
            )

        else:
            answer = response.content

        source_pages = sorted(
            set(doc.metadata.get("page", 0) + 1 for doc in results)
        )

        return {
            "answer": answer,
            "source_pages": source_pages
        }
