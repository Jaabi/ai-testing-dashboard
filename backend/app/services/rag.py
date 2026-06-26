import json
import re
from typing import Any

from langchain_groq import ChatGroq

from app.config import settings
from app.services.ingestion import get_collection, get_embeddings


SYSTEM_PROMPT = """You are a senior SDET assistant. Use only the retrieved test failure context.
Respond in this exact format:

ROOT_CAUSE:
<one paragraph>

LIKELY_CULPRITS:
- <bullet 1>
- <bullet 2>

SUGGESTED_FIX:
```code
<concrete fix snippet>
```

CONFIDENCE:
<decimal between 0 and 1>
"""


def retrieve_context(user_id: int, query: str, top_k: int = 6) -> list[dict[str, Any]]:
    collection = get_collection()
    embeddings = get_embeddings()
    query_vector = embeddings.embed_query(query)
    results = collection.query(
        query_embeddings=[query_vector],
        n_results=top_k,
        where={"user_id": str(user_id)},
    )

    documents = results.get("documents", [[]])[0]
    metadatas = results.get("metadatas", [[]])[0]
    contexts: list[dict[str, Any]] = []
    for doc, meta in zip(documents, metadatas, strict=False):
        contexts.append(
            {
                "excerpt": doc,
                "test_name": meta.get("test_name", "unknown"),
                "run_id": int(meta.get("run_id", 0)),
                "status": meta.get("status", "failed"),
            }
        )
    return contexts


def _parse_structured_response(text: str) -> dict[str, Any]:
    root_match = re.search(r"ROOT_CAUSE:\s*(.*?)\s*LIKELY_CULPRITS:", text, re.DOTALL | re.IGNORECASE)
    culprits_match = re.search(r"LIKELY_CULPRITS:\s*(.*?)\s*SUGGESTED_FIX:", text, re.DOTALL | re.IGNORECASE)
    fix_match = re.search(r"SUGGESTED_FIX:\s*(.*?)\s*CONFIDENCE:", text, re.DOTALL | re.IGNORECASE)
    confidence_match = re.search(r"CONFIDENCE:\s*([0-9.]+)", text, re.IGNORECASE)

    root_cause = root_match.group(1).strip() if root_match else text.strip()
    culprits_raw = culprits_match.group(1).strip() if culprits_match else ""
    likely_culprits = [
        line.lstrip("- ").strip()
        for line in culprits_raw.splitlines()
        if line.strip().startswith("-")
    ] or ["Insufficient context to determine culprits"]

    suggested_fix = fix_match.group(1).strip() if fix_match else "No fix suggested."
    suggested_fix = suggested_fix.replace("```code", "").replace("```", "").strip()

    confidence = 0.5
    if confidence_match:
        try:
            confidence = max(0.0, min(1.0, float(confidence_match.group(1))))
        except ValueError:
            confidence = 0.5

    return {
        "root_cause": root_cause,
        "likely_culprits": likely_culprits,
        "suggested_fix": suggested_fix,
        "confidence": confidence,
    }


def _groq_configured() -> bool:
    key = settings.groq_api_key.strip()
    return bool(key) and key not in {"your_groq_api_key_here", "changeme", "dummy_key"}


def generate_investigation(user_id: int, query: str) -> tuple[dict[str, Any], list[dict[str, Any]], str]:
    contexts = retrieve_context(user_id, query)
    if not contexts:
        fallback = {
            "root_cause": "No matching failure context was found in your uploaded test history.",
            "likely_culprits": ["Upload JUnit XML or JSON results with failing tests first."],
            "suggested_fix": "Upload a test results file, then ask your question again.",
            "confidence": 0.2,
        }
        return fallback, [], json.dumps(fallback, indent=2)

    context_block = "\n\n---\n\n".join(
        f"Test: {ctx['test_name']}\nRun: {ctx['run_id']}\n{ctx['excerpt']}" for ctx in contexts
    )

    if not _groq_configured():
        parsed = {
            "root_cause": "Groq API key is not configured. Retrieved relevant failures from your history.",
            "likely_culprits": [ctx["test_name"] for ctx in contexts[:3]],
            "suggested_fix": contexts[0]["excerpt"][:500],
            "confidence": 0.4,
        }
        raw = json.dumps(parsed, indent=2)
        return parsed, contexts, raw

    try:
        llm = ChatGroq(
            api_key=settings.groq_api_key,
            model=settings.groq_model,
            temperature=0.2,
        )
        messages = [
            ("system", SYSTEM_PROMPT),
            ("human", f"Question: {query}\n\nRetrieved context:\n{context_block}"),
        ]
        response = llm.invoke(messages)
        raw = response.content if hasattr(response, "content") else str(response)
        parsed = _parse_structured_response(raw)
        return parsed, contexts, raw
    except Exception:
        parsed = {
            "root_cause": "Unable to reach Groq LLM. Retrieved relevant failures from your history instead.",
            "likely_culprits": [ctx["test_name"] for ctx in contexts[:3]],
            "suggested_fix": contexts[0]["excerpt"][:500],
            "confidence": 0.35,
        }
        raw = json.dumps(parsed, indent=2)
        return parsed, contexts, raw
