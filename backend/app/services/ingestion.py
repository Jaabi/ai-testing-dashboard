from functools import lru_cache
from typing import Any

import chromadb
from chromadb.config import Settings as ChromaSettings
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_community.embeddings import HuggingFaceEmbeddings

from app.config import settings
from app.models.test_case import TestCase


@lru_cache
def get_embeddings() -> HuggingFaceEmbeddings:
    return HuggingFaceEmbeddings(model_name=settings.embedding_model)


@lru_cache
def get_chroma_client() -> chromadb.Client:
    settings.ensure_dirs()
    return chromadb.PersistentClient(
        path=settings.chroma_persist_dir,
        settings=ChromaSettings(anonymized_telemetry=False),
    )


def get_collection():
    client = get_chroma_client()
    return client.get_or_create_collection(name="test_failures")


def _build_failure_document(test_case: TestCase, run_id: int) -> str:
    parts = [
        f"Test: {test_case.name}",
        f"Status: {test_case.status}",
    ]
    if test_case.message:
        parts.append(f"Message: {test_case.message}")
    if test_case.stack_trace:
        parts.append(f"Stack trace:\n{test_case.stack_trace}")
    parts.append(f"Run ID: {run_id}")
    return "\n".join(parts)


def ingest_test_failures(user_id: int, run_id: int, test_cases: list[TestCase]) -> int:
    failures = [tc for tc in test_cases if tc.status == "failed"]
    if not failures:
        return 0

    documents: list[str] = []
    metadatas: list[dict[str, Any]] = []
    ids: list[str] = []

    for test_case in failures:
        text = _build_failure_document(test_case, run_id)
        splitter = RecursiveCharacterTextSplitter(chunk_size=800, chunk_overlap=100)
        chunks = splitter.split_text(text)
        for index, chunk in enumerate(chunks):
            doc_id = f"user-{user_id}-run-{run_id}-case-{test_case.id}-chunk-{index}"
            documents.append(chunk)
            metadatas.append(
                {
                    "user_id": str(user_id),
                    "run_id": str(run_id),
                    "test_name": test_case.name,
                    "status": test_case.status,
                    "chunk_type": "failure",
                }
            )
            ids.append(doc_id)

    if not documents:
        return 0

    embeddings = get_embeddings()
    vectors = embeddings.embed_documents(documents)
    collection = get_collection()
    collection.upsert(ids=ids, documents=documents, embeddings=vectors, metadatas=metadatas)
    return len(documents)
