# Parakh QZ - Current Project Report

## 1. Current State Summary

Parakh QZ is a role-based adaptive assessment platform with three primary personas:

- Student
- Instructor
- Admin

The system is running as a monorepo with:

- Web app (React + Vite)
- API server (Express + TypeScript + Drizzle)
- Background worker (BullMQ + Redis)
- PostgreSQL as the primary datastore
- Redis for queue and short-lived caching
- Gemini integration for AI-assisted analysis and AI-generated practice sets
- Dockerized deployment with GitHub Actions workflow

The latest implemented scope includes:

- CSV ingestion and background processing
- Subject/category-aware adaptive quiz generation
- AI-generated practice sets (subject prompt and notes PDF)
- Timed quiz auto-submit
- Anti-cheat auto-fail on tab/window focus violation
- Student performance analysis with AI + fallback logic

---

## 2. Implemented Features (As of Now)

## 2.1 Authentication and Access Control

- User registration and login (JWT-based)
- Role-aware access for student, instructor, admin
- Admin registration route available
- Forgot-password and reset-password endpoints available
- Role middleware protection over admin/instructor capabilities
- Auth endpoint rate limiting enabled

## 2.2 Student Features

- Student profile fetch and update
- Student dashboard with:
  - mastery summary
  - recent attempts
  - weak subject indicators
- Subject list discovery for enrolled context
- Quiz browsing and quiz-by-subject listing
- Quiz attempt lifecycle:
  - start attempt
  - submit attempt
  - score computation
  - mastery and question-stat update
- Timed attempt behavior:
  - countdown based on quiz metadata time_limit_minutes
  - auto-submit on timeout
- Anti-cheat behavior:
  - attempt auto-finalized as failed on tab hide/window blur
  - fail reason persisted in attempt metadata
- Adaptive quiz generation:
  - personalized difficulty mix based on mastery
  - includes previously wrong questions for reinforcement
- Adaptive quiz play view in UI
- Performance analysis page:
  - strengths
  - weaknesses
  - recommendations
  - motivational summary

## 2.3 Instructor Features

- Instructor profile read/update
- Upload questions via CSV (instructor/admin shared access)
- Track CSV upload jobs with status and summary
- Generate merged quizzes from multiple subjects
- AI practice generation modes:
  - Generate by subject prompt/config
  - Generate from uploaded notes PDF
- Practice generation controls exposed in UI:
  - Upload CSV
  - Generate Quiz (practice set)
  - Upload Notes
- Instructor analytics endpoints:
  - question stats
  - student progress
  - quiz analytics

## 2.4 Admin Features

- Create instructor accounts
- Manage instructors (list/get/update/delete)
- Manage academic hierarchy:
  - courses
  - branches
  - academic years
  - subjects
- Read hierarchy/catalog endpoints shared to relevant roles

## 2.5 AI and Personalization Features

- AI student analysis using Gemini (gemini-2.5-flash)
- Fallback rule-based analysis if AI is unavailable/fails
- AI practice set generation service:
  - strict JSON extraction and schema validation with zod
  - generated question validation (options, difficulty, answer)
  - source-tagged metadata (subject_prompt or notes_pdf)
  - time_limit metadata per generated set
- Notes PDF flow:
  - PDF text extraction
  - prompt construction from extracted notes
  - practice set creation and persistence

## 2.6 Background Processing and Data Pipelines

- CSV import handled asynchronously with worker queue
- Job state transitions:
  - pending -> processing -> done/failed
- Row-level validation and partial-failure tolerance
- Auto creation/reuse of quiz entries during import
- Post-import metrics persisted for admin/instructor visibility

## 2.7 Security and Reliability Features

- Helmet, CORS controls, body-size limits
- JWT auth middleware and role middleware
- Rate limiting on sensitive endpoints
- Centralized error middleware
- Logging via Morgan + Winston
- Health endpoint for service monitoring

## 2.8 DevOps and Deployment Features

- Dockerized services:
  - server
  - worker
  - web
  - postgres
  - redis
- Caddy-based web serving for SPA
- GitHub Actions pipeline:
  - image build and push (GHCR)
  - remote deploy over SSH
  - compose pull/up orchestration
  - DB migrate command in deploy sequence

---

## 3. Technical Communication Architecture

This section focuses on runtime communication contracts and interaction paths, not folder structure.

## 3.1 Component Communication Map

```mermaid
flowchart LR
  U[User Browser] -->|HTTPS| W[Web App]
  W -->|REST JSON over HTTPS| API[Express API]

  API -->|SQL via Drizzle| PG[(PostgreSQL)]
  API -->|Cache/Queue protocol| R[(Redis)]
  API -->|Enqueue CSV Jobs| Q[BullMQ Queue]

  WK[Worker] -->|Consume Jobs| Q
  WK -->|SQL Writes/Updates| PG
  WK -->|File IO CSV| FS[(Uploads Storage)]

  API -->|LLM Prompt/Response HTTPS| AI[Gemini API]

  CI[GitHub Actions] -->|Build/Push Images| GHCR[(Container Registry)]
  CI -->|SSH Deploy Commands| VPS[Deployment Host]
  VPS -->|docker compose pull/up| SRV[Running Services]
```

## 3.2 Communication Patterns by Channel

- Web <-> API
  - Pattern: synchronous request/response
  - Protocol: HTTP(S), JSON payloads, bearer JWT
  - Typical operations: auth, quiz fetch, attempt start/submit, adaptive generation, analysis fetch

- API <-> PostgreSQL
  - Pattern: transactional CRUD/query
  - Protocol: SQL via Drizzle ORM
  - Critical writes: attempts, attempt answers, mastery, question stats, generated quizzes, CSV job records

- API <-> Redis
  - Pattern: low-latency cache + queue backend
  - Cache key example: mastery:<studentId>
  - Queue producer: API publishes CSV-import jobs

- Worker <-> Redis/Queue
  - Pattern: async job consumption with concurrency
  - Behavior: retries/fail handling and job status persistence

- Worker/API <-> File Storage
  - Pattern: temporary upload read-process-delete lifecycle
  - Used for: CSV imports and notes PDF ingestion

- API <-> Gemini
  - Pattern: LLM inference call
  - Input: structured prompt from mastery/performance or notes/subject configs
  - Output: normalized JSON, schema-validated before persistence/response

- CI/CD <-> Runtime Host
  - Pattern: image pipeline + remote orchestration
  - Build artifacts: container images
  - Deployment actions: pull, restart services, run migrations

## 3.3 Core Runtime Sequences

### A) Standard quiz attempt with timeout/anti-cheat

```mermaid
sequenceDiagram
  participant S as Student Browser
  participant A as API Server
  participant D as PostgreSQL

  S->>A: GET quiz details
  A->>D: Fetch quiz/questions
  D-->>A: Quiz payload
  A-->>S: Quiz response (no correct answers)

  S->>A: POST attempts/start
  A->>D: Create attempt(status=started)
  D-->>A: Attempt ID
  A-->>S: Attempt started

  Note over S: Timer runs on client
  Note over S: Visibility/blur monitored for anti-cheat

  alt timeout or anti-cheat trigger
    S->>A: POST attempts/submit(mode=timeout|anti_cheat)
  else normal completion path
    S->>A: POST attempts/submit(mode=manual)
  end

  A->>D: Grade answers + persist attempt answers
  A->>D: Update attempt status/metadata
  A->>D: Update mastery + question stats (if not anti-cheat fail)
  A-->>S: Result(score,total,status,reason?)
```

### B) CSV upload and background import

```mermaid
sequenceDiagram
  participant I as Instructor/Admin UI
  participant A as API Server
  participant R as Redis Queue
  participant W as Worker
  participant D as PostgreSQL

  I->>A: Upload CSV + mapping + target subject/quiz
  A->>D: Create csv_import_job(status=pending)
  A->>R: Enqueue csv-import job
  A-->>I: Job accepted

  W->>R: Consume job
  W->>D: Mark processing
  W->>D: Upsert/insert quizzes + questions
  W->>D: Mark done/failed + summary

  I->>A: Poll upload-jobs
  A->>D: Read job states
  A-->>I: processed/errors/status
```

### C) AI practice set generation from notes PDF

```mermaid
sequenceDiagram
  participant UI as Instructor UI
  participant A as API Server
  participant P as PDF Parser
  participant G as Gemini API
  participant D as PostgreSQL

  UI->>A: POST upload-notes (PDF + generation params)
  A->>P: Extract text from PDF
  P-->>A: Notes text
  A->>G: Prompt with subject + constraints + notes
  G-->>A: Generated JSON questions
  A->>A: Validate schema and normalize
  A->>D: Insert practice quiz + questions
  A-->>UI: Generated practice set metadata
```

## 3.4 Communication Guarantees and Constraints

- Synchronous APIs return immediate validation and role-auth errors.
- Asynchronous CSV flow decouples upload request latency from heavy ingestion work.
- Adaptive generation depends on cached or DB mastery profile; cache is invalidated after submissions.
- Anti-cheat finalization is enforced by UI trigger plus server-side status semantics.
- AI output is not trusted directly; it is parsed and schema-validated before DB writes.

---

## 4. Integrations and Improvements Block

## 4.1 High-Value Integrations to Add

- LMS integration (Moodle/Canvas/Google Classroom) for roster and grade sync
- SSO integration (OIDC/SAML) for institutional identity
- Notification integration:
  - email + SMS/WhatsApp for quiz windows and reminders
- Proctoring telemetry integration:
  - optional webcam/process/network signals (policy-bound)
- Observability integration:
  - OpenTelemetry + centralized traces/log metrics dashboards
- Content source integrations:
  - Drive/OneDrive/Notion for note ingestion

## 4.2 Product and Platform Improvements

- Adaptive engine maturity:
  - richer mastery model (topic-level Bayesian/IRT)
  - spaced repetition scheduling
  - long-term retention scoring
- Anti-cheat hardening:
  - configurable violation thresholds
  - suspicious pattern audit logs
  - server corroboration with heartbeat checks
- Assessment quality:
  - question quality scoring
  - duplicate/near-duplicate detection
  - distractor quality checks
- AI generation safeguards:
  - moderation/classification guardrails
  - hallucination checks against syllabus/notes embeddings
  - human review workflow for generated sets
- Performance and scale:
  - read replicas, partitioning on attempts/answers
  - async analytics materialization
  - stronger cache strategy for dashboards
- Frontend quality:
  - route-level code splitting to reduce large bundle warnings
  - offline resilience and retry UX
- Testing and release safety:
  - API contract tests
  - e2e attempt and anti-cheat flows
  - migration smoke tests in deployment pipeline

## 4.3 Operational Improvements

- Secrets management via managed vault (instead of plain deploy env blob)
- Idempotent deployment/migration strategy with explicit rollback hooks
- SLOs/SLIs:
  - API p95 latency
  - queue lag and job success rate
  - quiz completion success rate
  - AI generation success/fallback ratio

## 4.4 Known Technical Gaps to Address Next

- Adaptive quiz submit currently relies on local result handling in UI flow; a dedicated adaptive-attempt persistence endpoint would improve traceability and analytics consistency.
- GitHub workflow secret-name diagnostics in editor are advisory; documenting required secrets centrally will reduce setup friction for new environments.

---

## 5. Conclusion

Parakh QZ has progressed from a basic adaptive quiz platform to a broader intelligent assessment system with:

- role-based operations,
- asynchronous ingestion,
- AI-driven generation and analysis,
- timed/anti-cheat attempt control,
- and deployable containerized infrastructure.

The next stage should focus on stronger analytics fidelity, proctoring robustness, integration readiness, and production-grade observability/testing depth.
