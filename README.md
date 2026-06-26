# AI Testing Dashboard

A full-stack dashboard for engineers and QA/SDETs to upload test results, investigate failures with RAG-powered AI chat, and track pass/fail trends.

## Features

- Upload JUnit XML or JSON test results
- Search and chat with test history using natural language
- AI explanations for failures with suggested fixes and confidence scores
- Dashboard and reports with Chart.js trends
- JWT authentication
- Docker deployment for Render/Railway

## Architecture

```mermaid
flowchart TB
    subgraph frontend [ReactFrontend]
        Login[LoginPage]
        Dashboard[DashboardPage]
        Upload[UploadPage]
        Chat[ChatPage]
        Reports[ReportsPage]
    end

    subgraph backend [FastAPIServer]
        AuthRouter["/auth"]
        TestsRouter["/tests"]
        UploadRouter["/upload"]
        ChatRouter["/chat"]
        ReportsRouter["/reports"]
    end

    subgraph storage [Storage]
        SQLite[(SQLite)]
        FileStore[UploadedFiles]
        Chroma[(ChromaDB)]
    end

    subgraph ai [AILayer]
        Embeddings[sentence-transformers]
        Groq[GroqLLM]
    end

    frontend -->|JWT REST| backend
    UploadRouter --> FileStore
    UploadRouter --> SQLite
    UploadRouter --> Embeddings
    Embeddings --> Chroma
    ChatRouter --> Chroma
    ChatRouter --> Groq
    ReportsRouter --> SQLite
```

## Tech stack

- Backend: FastAPI, SQLAlchemy, SQLite
- AI: LangChain, Chroma, sentence-transformers, Groq
- Frontend: React, TypeScript, Tailwind CSS, Chart.js
- Deployment: Docker, Render blueprint

## Quick start (local)

1. Copy environment variables:

```bash
cp .env.example .env
```

2. Add your Groq API key to `.env`.

3. Start with Docker Compose:

```bash
docker compose up --build
```

4. Open the app:

- Frontend: http://localhost:5173
- API docs: http://localhost:8000/docs
- Health: http://localhost:8000/health

## Manual local setup

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cd ..
cp .env.example .env
uvicorn app.main:app --app-dir backend --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Demo walkthrough

1. Register or sign in at `/login`.
2. Go to **Upload** and drop `backend/tests/fixtures/sample-junit.xml`.
3. Open **Chat** and ask: `Why are my login tests failing on Chrome?`
4. Review the AI root cause, culprits, suggested fix, and confidence score.
5. Mark the response as helpful.
6. Visit **Reports** to view trends and export a markdown report.

You can also upload `backend/tests/fixtures/sample-results.json` to demo payment integration failures.

## Production deploy

Build and run the production image:

```bash
docker compose -f docker-compose.prod.yml up --build
```

Or deploy to Render using `render.yaml` and set:

- `GROQ_API_KEY`
- `JWT_SECRET`
- `CORS_ORIGINS` to your deployed URL

The production container serves the built React app from FastAPI static files on port 8000.

## API overview

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/health` | Health check |
| POST | `/auth/register` | Create account |
| POST | `/auth/login` | Get JWT |
| GET | `/auth/me` | Current user |
| POST | `/upload` | Upload test results |
| GET | `/tests` | List test runs |
| GET | `/tests/{id}` | Run detail |
| POST | `/chat` | RAG investigation |
| POST | `/chat/{id}/feedback` | Helpful feedback |
| GET | `/reports/trends` | Pass/fail trends |
| GET | `/reports/export/{run_id}` | Markdown export |

## Environment variables

See [`.env.example`](.env.example).

## Sample fixtures

- [`backend/tests/fixtures/sample-junit.xml`](backend/tests/fixtures/sample-junit.xml)
- [`backend/tests/fixtures/sample-results.json`](backend/tests/fixtures/sample-results.json)
