# SRAS V1 — Detailed Implementation Plan

**Source documents:** `School_Result_Automation_PRD_V1.md` and `School_Result_Automation_SAD_V1.md`  
**Product:** School Result Automation System (SRAS)  
**Target release:** V1, one school, desktop-first web application  
**Team assumption:** three developers; one shared QA/release responsibility  
**Primary outcome:** a teacher can upload handwritten mark-register images, correct and approve OCR output, generate a school-approved *editable* Excel result workbook, review it, finalize it, optionally export a PDF, and later download the immutable final report.

---

## 1. Implementation contract

### 1.1 Non-negotiable V1 product rules

1. This is a **single-school** system. Do not add a `school_id`, tenancy middleware, school switcher, or cross-school administration in V1.
2. The only application roles are `ADMIN` and `TEACHER`.
3. OCR output is always a draft. It must never create or update final marks before a teacher explicitly approves the OCR review step.
4. A report is final only after a teacher explicitly approves the generated preview.
5. A finalized report is immutable. Corrections create a new report version; they never alter an existing finalized file or its audit history.
6. Excel (`.xlsx`) is the primary deliverable. PDF is optional and is generated only from the same finalized workbook data.
7. Original uploads, templates, generated XLSX files, and generated PDFs live in object storage; PostgreSQL stores metadata and object keys only.
8. Every state-changing action creates an audit record.
9. All APIs are under `/api/v1`; the browser never receives storage-account credentials.
10. Before development begins, obtain at least one real, approved school result workbook and 15–30 representative register images. These are required test fixtures, not optional examples.

### 1.2 Explicit V1 scope

| Area | Deliver in V1 |
|---|---|
| Identity | Admin/teacher login, logout, password reset by admin, role authorization |
| Academic data | Academic sessions, classes, sections, subjects, students, exams, exam subjects, marks |
| OCR workflow | Image upload, OCR job, extracted draft rows, confidence/warnings, editable side-by-side review, approval |
| Reporting | Approved template selection, workbook generation, browser preview, final approval, XLSX download, optional PDF |
| Governance | Report history, audit log, secure file access, backups, health checks |
| Operations | Docker local development, migrations, CI checks, Azure deployment configuration |

### 1.3 Deliberately excluded from V1

Do not implement parent/student logins, notifications, attendance, fees, timetable, homework, mobile apps, prediction/analytics, multi-school tenancy, public report links, or direct editing of final data through the spreadsheet viewer.

### 1.4 Decisions that must be confirmed with the school before coding the corresponding module

These are product-policy inputs, not items engineers should silently invent. Record the answer in `docs/decision-log.md`; make the selected rule configurable only when the school needs variation.

| Decision | Required answer |
|---|---|
| Student identifier | Admission number format, uniqueness, whether it can change |
| Marking policy | Maximum marks, passing marks, grading bands, absent notation, whether decimals are permitted |
| Result policy | Which subjects count toward total/percentage, failure rule, rank rule, tie-breaker, whether ranks are class- or section-wide |
| Registers | Expected layout(s), language/script, maximum number of rows/page, whether names and admission numbers are present |
| Template | One canonical workbook per report type/class or multiple templates; exact sheets/cells/formulas allowed to be modified |
| PDF | Whether PDF export is required at release, and required page/print settings |
| Data retention | How long images and generated reports must be retained; who may delete drafts |
| Admin ownership | Who provisions initial admin and who is allowed to manage accounts/templates |

Until confirmed, implement the following safe defaults: integer marks only; an absent student uses an explicit `ABSENT` status, not a zero; no report can finalize with missing required marks; rank is based on descending total, ties share rank, and the next rank is skipped (competition ranking); templates have an explicit mapping manifest.

---

## 2. Product behavior and permissions

### 2.1 Roles

| Capability | Teacher | Admin |
|---|---:|---:|
| Sign in and view own dashboard | Yes | Yes |
| Create/upload an OCR batch | Yes | Yes |
| Edit/approve own OCR batch | Yes | Yes |
| View another teacher's draft batch | No | Yes |
| Create/edit academic master data | Read only | Yes |
| Manage users and reset passwords | No | Yes |
| Upload, validate, activate, retire templates | No | Yes |
| Generate/finalize reports for assigned classes | Yes | Yes |
| View/download report history for assigned classes | Yes | Yes |
| View all reports and all audit records | No | Yes |

For V1, “assigned classes” is represented by `teacher_class_assignments`. If the school does not require restrictions initially, admins create an assignment for every teacher/class pair instead of bypassing authorization checks.

### 2.2 Required screens and exact primary actions

1. **Login:** email/username and password; show a generic invalid-credentials message; route to dashboard after success.
2. **Teacher dashboard:** show active exam/class work, draft OCR batches, reports awaiting finalization, recently finalized reports, and a large “Start result preparation” action.
3. **Admin dashboard:** show counts for active students, active exams, outstanding drafts, recent reports, failed OCR jobs, and an audit-log link.
4. **Result setup wizard:** choose academic session → class/section → exam → applicable exam subjects. Disable Continue until each selection is valid.
5. **Image upload:** accept only approved image types and size limits; show thumbnails, reorder/remove controls, per-file status, and an explicit “Process OCR” button.
6. **OCR processing state:** poll job status; show a recoverable failure message and Retry only when retryable.
7. **OCR review:** image pane on left, editable row grid on right; display each field confidence and validation warning; support row add/remove, student matching, marks correction, and save draft. “Approve OCR data” is disabled until no blocking validation errors remain.
8. **Template selection:** list only active templates compatible with the selected exam/class report type; show template name, version, sample/download link, and validation state.
9. **Report preview:** show generated workbook preview and a data summary (student count, total marks, failed validations). Allow editing source marks through a controlled edit form/grid, then regenerate; do not provide arbitrary browser spreadsheet editing in V1.
10. **Finalize:** show a confirmation dialog naming the exam/class/template version and generated timestamp. The affirmative action creates a new immutable report version.
11. **Report details/history:** list versions and creation/finalization metadata, with signed download links for available XLSX/PDF files.
12. **Admin master-data screens:** list/create/edit/archive sessions, classes, sections, subjects, students, exams, exam subjects, users, assignments, and templates.
13. **Audit log:** filter by date, actor, entity type, entity ID, and action; display old/new summaries without secrets.

### 2.3 UX acceptance rules

- One main action is visible per screen; labels use teacher language, not technical terms.
- Buttons are at least 44 px high; destructive actions require confirmation.
- Forms have field-level errors and preserve valid input after a server validation failure.
- Do not expose raw OCR engine output or Python exceptions to users.
- Every long-running action has a progress/status indicator and a safe exit path.
- Keyboard navigation, visible focus states, color-independent error indicators, and readable contrast are release requirements.

---

## 3. Reference architecture and repository structure

### 3.1 Chosen architecture

Use a modular monolith: Next.js frontend, FastAPI backend, PostgreSQL, and Azure Blob Storage. Keep OCR and document generation behind backend interfaces so they can later move to workers without changing API contracts. For V1, use FastAPI background tasks only for short work; add a queue only if measured OCR/PDF workloads make request processing unreliable.

```text
Browser (Next.js/TypeScript)
        │ HTTPS + JSON / short-lived download URLs
FastAPI modular monolith
 ├─ auth / authorization
 ├─ academic master data
 ├─ upload + OCR orchestration
 ├─ OCR review + marks validation
 ├─ template registry + workbook generator
 ├─ report lifecycle
 └─ audit + storage adapters
        ├─ PostgreSQL (transactional records)
        └─ Azure Blob Storage (private objects)
```

### 3.2 Repository layout

```text
sras/
  apps/
    web/                         # Next.js application
      app/                       # routes and layouts
      components/                # reusable UI components
      features/                  # feature-local UI, API hooks, schemas
      lib/                       # API client, auth helpers, utilities
      tests/                     # unit/component/e2e tests
    api/                         # FastAPI application
      app/
        api/v1/                  # routers only; no business logic
        core/                    # settings, security, logging
        db/                      # session, models, migrations support
        modules/                 # one folder per bounded module
        services/                # shared adapters (storage, OCR, workbook)
        schemas/                 # Pydantic request/response models
      tests/                     # unit, integration, API tests
  packages/
    template-contract/           # JSON schema + examples for template maps
  infra/
    docker/                      # local compose files
    azure/                       # Bicep/Terraform, deployment notes
  docs/
    decision-log.md
    runbook.md
    api-conventions.md
  fixtures/
    sanitized/                   # non-production images/templates only
```

### 3.3 Engineering conventions to establish on day 1

- Python: Python 3.12, Ruff formatting/linting, mypy where practical, pytest, SQLAlchemy 2.x, Alembic, Pydantic v2.
- Web: current supported Next.js, TypeScript strict mode, ESLint, Prettier, Tailwind, TanStack Query, React Hook Form plus Zod.
- API: snake_case JSON fields; ISO-8601 UTC timestamps; UUID primary IDs; pagination uses `limit`, `cursor`; errors use the envelope below.
- Commit messages follow Conventional Commits; pull requests require tests and a linked acceptance criterion.
- Never commit `.env`, real credentials, teacher/student data, or unredacted register images.

```json
{
  "error": {
    "code": "MARK_OUT_OF_RANGE",
    "message": "Mathematics mark must be between 0 and 100.",
    "field_errors": [{"field": "marks[2].score", "message": "Enter a value from 0 to 100."}],
    "request_id": "uuid"
  }
}
```

---

## 4. Data model and database migration plan

### 4.1 Common columns and database rules

Every primary table has `id UUID PK`, `created_at TIMESTAMPTZ NOT NULL`, `updated_at TIMESTAMPTZ NOT NULL`, and, where archival is relevant, `archived_at TIMESTAMPTZ NULL`. Use UTC in the database. Never hard-delete finalized reports, audit events, or storage metadata.

Use database foreign keys, named unique constraints, check constraints, and indexes; application validation alone is insufficient. Use PostgreSQL `NUMERIC(6,2)` for marks if policy allows decimals, otherwise enforce whole-number scores at validation time.

### 4.2 Tables, key fields, constraints, and indexes

| Table | Essential fields | Constraints / indexes |
|---|---|---|
| `users` | email, password_hash, full_name, role, is_active, last_login_at | unique normalized email; role enum; index `(role, is_active)` |
| `academic_sessions` | name, starts_on, ends_on, is_active | unique name; check start ≤ end |
| `classes` | name, display_order | unique name |
| `sections` | class_id, name, display_order | unique `(class_id, name)` |
| `subjects` | code, name, max_marks_default, pass_marks_default, is_active | unique code; marks checks ≥ 0 |
| `students` | admission_number, full_name, class_id, section_id, roll_number, is_active | unique admission number; unique active `(class_id, section_id, roll_number)`; indexes for class/section and normalized name |
| `teacher_class_assignments` | teacher_user_id, class_id, section_id nullable, session_id | unique assignment tuple; indexes by teacher and class |
| `exams` | session_id, name, starts_on, status | unique `(session_id, name)`; status enum `DRAFT/OPEN/CLOSED/ARCHIVED` |
| `exam_subjects` | exam_id, class_id, subject_id, max_marks, pass_marks, display_order, include_in_total | unique `(exam_id, class_id, subject_id)`; marks checks |
| `ocr_batches` | exam_id, class_id, section_id, creator_id, status, source_count, approved_at/by, error_code | status index plus `(exam_id,class_id,section_id)`; status enum below |
| `ocr_uploads` | batch_id, object_key, original_filename, mime_type, bytes, page_order, checksum_sha256, status | unique `(batch_id,page_order)` and checksum index |
| `ocr_draft_rows` | batch_id, row_number, raw_name, raw_admission_number, matched_student_id, review_status, source_upload_id, source_bbox_json | unique `(batch_id,row_number)`; index `(batch_id,review_status)` |
| `ocr_draft_marks` | draft_row_id, exam_subject_id, raw_text, parsed_score, status, confidence | unique `(draft_row_id,exam_subject_id)`; score checks deferred to validation service |
| `marks` | student_id, exam_subject_id, score, mark_status, source_batch_id, approved_by, approved_at | unique `(student_id,exam_subject_id)`; indexes by exam subject/student; status enum `PRESENT/ABSENT/EXEMPT` |
| `templates` | name, report_type, version, xlsx_object_key, mapping_object_key, status, uploaded_by, checksum_sha256 | unique `(name,version)`; at most one active version per named report type enforced in service/partial index |
| `report_drafts` | exam_id, class_id, section_id, template_id, source_data_hash, generated_xlsx_key, preview_status, created_by | index by scope/status; drafts may be replaced, never treated as final |
| `reports` | report_draft_id, version, status, finalized_by/at, final_xlsx_key, final_pdf_key nullable, source_data_hash, template_checksum | unique `(exam_id,class_id,section_id,version)`; status enum `FINALIZED/SUPERSEDED` |
| `audit_logs` | actor_id nullable, action, entity_type, entity_id, request_id, ip_hash, before_json, after_json, occurred_at | indexes `(entity_type,entity_id,occurred_at)` and `(actor_id,occurred_at)`; append-only |

### 4.3 Required lifecycle enums

```text
ocr_batches: UPLOADING → READY_FOR_OCR → PROCESSING → REVIEW_REQUIRED
             → APPROVED | OCR_FAILED | VALIDATION_BLOCKED | CANCELLED

ocr_draft_rows: UNMATCHED | MATCHED | NEEDS_REVIEW | APPROVED | EXCLUDED

report_drafts: GENERATING → READY_FOR_REVIEW | GENERATION_FAILED | STALE | DISCARDED

reports: FINALIZED → SUPERSEDED
```

Only the transition service may change state. Each transition must validate its source state, actor authorization, required data, and audit event in one database transaction where possible.

### 4.4 Migration sequence

1. Initialize Alembic and make a baseline migration that creates extensions, enums, and common timestamp handling.
2. Add identity and academic-master tables.
3. Add exams and exam-subject policy tables.
4. Add OCR batch/upload/draft tables.
5. Add final marks and create the approved-mark uniqueness constraint.
6. Add templates, report drafts, reports, and audit logs.
7. Add indexes only after query shapes are defined; document each index's supporting endpoint.
8. Seed a non-production admin, an academic session, class/section, subjects, students, exam, and a sample template through an idempotent development seed command.
9. Test both `alembic upgrade head` on an empty database and an upgrade from the prior migration in CI.

---

## 5. Core domain rules and algorithms

### 5.1 Mark validation

For every required active student and `exam_subject`:

1. Resolve the student roster from selected class/section at report generation time.
2. Require exactly one `marks` record unless the student is explicitly excluded by documented school policy.
3. Require `mark_status` to be `PRESENT`, `ABSENT`, or `EXEMPT`.
4. For `PRESENT`, require a numeric score between `0` and that exam subject's `max_marks` inclusive.
5. For `ABSENT` and `EXEMPT`, require `score = NULL`; use the configured display label in reports.
6. Reject duplicate subject records, inactive students, wrong-class students, and a mark attached to another exam.
7. Return all violations together so the teacher can fix them in one review pass.

### 5.2 Derived result calculation

Implement this pure backend service with unit tests before building the workbook generator.

1. Sort students by configured roll number, then normalized full name, for deterministic input order.
2. For each student, collect marks by `exam_subject.display_order`.
3. Compute `maximum_total` as the sum of included subject maximum marks.
4. Compute `obtained_total` as the sum of present scores. Do not silently count absence as zero; use school policy to determine display/result status.
5. Compute percentage as `(obtained_total / maximum_total) * 100`, rounded only for display (store precision sufficient for ranking).
6. Determine per-subject pass/fail using subject pass marks and absence/exemption policy.
7. Determine overall result with the school-approved rule; default is `PASS` only if every included required subject is passed and no required mark is absent.
8. Apply grading bands from a validated configuration document/table once supplied; until then omit grade from templates rather than inventing one.
9. Rank only eligible students according to the documented result/rank policy. Use deterministic tie ordering: score descending, then percentage descending, then admission number ascending. Display rank according to competition-ranking default.
10. Return an immutable calculation DTO containing all raw and derived values. The XLSX/PDF generators receive this DTO, not live ORM objects.

### 5.3 OCR review approval transaction

When a teacher clicks **Approve OCR data**:

1. Reload the batch with a row lock; reject if status is not `REVIEW_REQUIRED` or `VALIDATION_BLOCKED`.
2. Verify actor owns the batch or is admin and is assigned to the class.
3. Re-run all row matching and mark validation server-side; never trust UI validation.
4. Require every included row to be matched to exactly one active student and every required subject mark to be valid.
5. Detect clashes with already-approved marks for the same student/exam subject. Require an explicit replacement workflow; do not overwrite silently.
6. Upsert final marks in a transaction, tagging each one with `source_batch_id`, reviewer and timestamp.
7. Mark rows approved, set batch `APPROVED`, write a single batch audit event plus per-record audit summaries, and commit.
8. Invalidate any non-final report drafts with the same exam/class/section by marking them `STALE`.

### 5.4 Report finalization transaction

1. Require report draft status `READY_FOR_REVIEW`; reject stale, failed, or already-finalized drafts.
2. Recalculate the report data and compute a canonical `source_data_hash`.
3. Compare that hash to the draft's hash. If different, set draft `STALE` and require regeneration.
4. Verify the template version/checksum still matches the draft.
5. Promote/copy the reviewed XLSX to its permanent object key; generate PDF if requested and configured.
6. Create the next report version in a transaction; never update an existing `FINALIZED` row.
7. Set previous latest finalized report for that scope to `SUPERSEDED` only after the new file is safely stored.
8. Write the audit event, then return download metadata. If object-storage promotion fails, do not create a report row.

---

## 6. OCR and upload implementation

### 6.1 OCR provider adapter

Define an `OCRProvider` interface with `extract_register(image_bytes, expected_columns) -> OCRExtraction`. Keep provider-specific SDK code in one adapter. The domain output must include extracted field text, confidence if available, source image/page, and bounding box coordinates. This makes Azure AI Document Intelligence, AWS Textract, or a local/manual stub interchangeable.

Start with one provider selected after a spike using real sanitized register samples. The spike must measure: row detection success, admission-number accuracy, mark accuracy, processing latency, cost per page, error handling, and availability in the deployment region. Do not promise the PRD's 15-second goal before measuring actual registers.

### 6.2 Upload security and processing steps

1. Frontend calls `POST /uploads/initiate` with filenames, MIME types, byte counts, and target OCR batch context.
2. Backend authorizes actor, validates max file count/size/type, creates batch/upload rows, and returns short-lived, single-object upload URLs.
3. Browser uploads directly to private blob paths of the form `uploads/{batch_id}/{upload_id}/original`.
4. Browser calls `POST /ocr-batches/{id}/complete-upload` only after successful uploads.
5. Backend verifies each object exists, validates file signatures (not only browser MIME), computes/records checksum, and changes batch to `READY_FOR_OCR`.
6. Backend starts processing; OCR adapter writes only draft rows/marks and never touches `marks`.
7. Backend marks the batch `REVIEW_REQUIRED`, `VALIDATION_BLOCKED`, or `OCR_FAILED`, records detailed logs, and exposes a safe status message.

### 6.3 Input limits and failures

- Allow `.jpg`, `.jpeg`, `.png`, and `.webp` only until PDF input is explicitly required.
- Set exact limits in configuration (initial default: 10 files/batch, 10 MB/file, 50 MB/batch); validate in frontend and backend.
- Reject password-protected/corrupt images, unsupported MIME, oversized input, and malformed image headers.
- Use content-addressed checksums to warn on duplicate image submissions within the same batch.
- Preserve original image records even after an OCR retry; retries create an attempt record or incremented attempt metadata.
- Make retry allowed only for transient provider/storage errors, never as a way to bypass validation.

### 6.4 Matching behavior

1. First match normalized admission number exactly.
2. If absent/no exact match, search normalized student name within the selected class/section.
3. Present suggested matches with confidence, but require teacher confirmation for non-exact matches.
4. Do not auto-create students from OCR.
5. Flag duplicate student matches across OCR rows and missing roster students as blocking review errors.

---

## 7. Template, workbook, preview, and PDF contract

### 7.1 Template intake process

An admin can upload only `.xlsx` files. The backend stores the original template and a separate mapping manifest. The system must validate a template before it becomes `ACTIVE`; a file upload alone is not activation.

Create a template mapping JSON schema in `packages/template-contract`. Each map identifies the template version, target sheets, fixed metadata cells, header cells, first student row, fields/columns, formulas to copy, print area, and supported report scope. Example concepts:

```json
{
  "schema_version": 1,
  "sheet": "Result Sheet",
  "student_start_row": 12,
  "columns": {
    "roll_number": "A",
    "admission_number": "B",
    "student_name": "C",
    "subject_scores": {"math": "D", "science": "E"},
    "total": "F",
    "percentage": "G",
    "result": "H",
    "rank": "I"
  },
  "metadata_cells": {"exam_name": "B4", "class_name": "B5", "session_name": "F4"},
  "formula_source_row": 12,
  "print_area": "A1:I45"
}
```

The real schema must not hard-code subject names; mapping resolves `exam_subject_id` or stable `subject_code`. Validate every referenced sheet/cell/column and verify that all required report fields are mapped.

### 7.2 Workbook generation rules

Use Python `openpyxl` for `.xlsx` manipulation. Never use CSV as the final report format. Do not re-create the workbook from scratch when an official template is supplied.

1. Load the selected stored template in a temporary, isolated working path.
2. Verify its checksum and mapping manifest against database metadata.
3. Write selected report metadata to allowed mapped cells only.
4. Copy/extend the template row style, formulas, validations, row heights, merged-cell behavior, borders, and number formats for each required student row.
5. Write raw scores/labels and derived values according to the approved calculation DTO.
6. Preserve all unowned worksheets, workbook settings, named ranges, print setup, and school formatting.
7. Set deterministic file name: `{session}_{exam}_{class}-{section}_v{version}.xlsx`, after safe slugification.
8. Save to temporary storage, reopen with `openpyxl` to validate workbook integrity, and compare expected populated cells/counts.
9. Store generated drafts separately from finalized report objects.

Do not rely on Excel to recalculate formulas on the server. Compute values in the backend, write values required for preview, and use template formulas only where explicitly validated. Use LibreOffice headless conversion for PDF only after a compatibility spike proves the official workbook renders correctly.

### 7.3 Preview implementation

V1 preview is a read-only rendered representation plus a source-data summary. Generate PDF or sheet images from the draft XLSX in the backend, store the preview artifact privately, and show it in an in-app document viewer. The user edits marks through controlled SRAS forms, not a third-party spreadsheet editor. After edits, the system creates a new draft and re-renders the preview.

Preview must show: template/version, data-generation timestamp, student count, missing/invalid mark count, total/percentage/rank columns where applicable, and a clear `DRAFT — NOT FINAL` label.

### 7.4 Template test matrix

For every active template version, keep a fixture and test:

- 0 students, 1 student, typical class, and maximum expected class size;
- names that require wrapping; long admission numbers; absent/exempt labels;
- all configured subjects; a failed student; tied ranks; missing mark validation;
- formulas/styles/merged cells/print areas survive;
- generated workbook opens in Microsoft Excel and LibreOffice;
- rendered preview contains no clipped rows, shifted headers, or blank expected values.

---

## 8. API design

Document each endpoint with request/response schemas, permission checks, state preconditions, error codes, audit action, and tests. Minimum endpoint set:

| Module | Endpoint and behavior |
|---|---|
| Auth | `POST /auth/login`, `POST /auth/logout`, `POST /auth/refresh`, `GET /auth/me`; admin-only user create/update/reset/deactivate |
| Academic | CRUD/list/archive endpoints for sessions, classes, sections, subjects, students, assignments, exams, and exam subjects |
| Upload | `POST /uploads/initiate`; direct object upload; `POST /ocr-batches/{id}/complete-upload`; `GET /ocr-batches/{id}` |
| OCR | `POST /ocr-batches`; `POST /ocr-batches/{id}/start`; `POST /ocr-batches/{id}/retry`; `GET /ocr-batches/{id}/draft-rows` |
| Review | `PATCH /ocr-batches/{id}/draft-rows/{row_id}`; `POST /ocr-batches/{id}/validate`; `POST /ocr-batches/{id}/approve` |
| Marks | filtered `GET /marks`; controlled correction endpoint that updates source marks with an audit reason and makes affected drafts stale; it never changes an already finalized report file; bulk validation endpoint |
| Templates | admin-only upload/create mapping/validate/activate/archive/list/download sample |
| Reports | `POST /report-drafts`; `GET /report-drafts/{id}`; `POST /report-drafts/{id}/regenerate`; `POST /report-drafts/{id}/finalize`; reports list/detail/download URL |
| Audit | admin-only paginated `GET /audit-logs` with server-side filters |
| Operations | unauthenticated liveness endpoint, authenticated/readiness-protected health endpoint |

Use `POST` action endpoints for state transitions rather than ambiguous generic `PATCH` calls. Return `409 Conflict` for stale draft/invalid state transition, `422` for validation errors, `403` for permission denial, `404` without existence details where disclosure would be unsafe, and `429` for rate limit exhaustion.

---

## 9. Security, privacy, reliability, and operations

### 9.1 Security implementation checklist

- Enforce HTTPS and secure cookies in production; configure trusted hosts and CORS to the known frontend origin only.
- Hash passwords with Argon2id; never log passwords, JWTs, signed URLs, or raw PII payloads.
- Use short-lived access tokens and refresh-token rotation/revocation. Store refresh token identifier/hash, not raw tokens.
- Enforce authorization in the service layer for every read and mutation; frontend route guards are convenience only.
- Validate all request payloads with Pydantic/Zod; set upload limits; escape user-controlled text rendered in UI.
- Use SQLAlchemy parameterized ORM queries; run migrations from a controlled deployment identity.
- Use private blobs and short-lived server-authorized download URLs; object keys are UUID-based, not filenames.
- Add rate limits for login, password reset, upload initiation, and report generation.
- Configure secret storage via Azure Key Vault (production) and `.env.example` only for local keys.
- Add dependency scanning and secret scanning to CI.

### 9.2 Audit events

Emit at minimum: login success/failure, logout, user/assignment/master-data mutations, upload initiated/completed, OCR start/success/failure/retry, OCR row edited, OCR approved, marks changed, template uploaded/validated/activated/archived, report draft generated/regenerated/staled, report finalized/superseded/downloaded, and authorization-denied attempt. Store actor, action, entity, timestamp, request ID, a minimal old/new summary, and privacy-safe client metadata.

### 9.3 Backup and recovery

- PostgreSQL: automated daily backups and point-in-time restore configured by platform; test restore before go-live.
- Storage: enable soft delete/versioning where Azure policy permits; document retention period.
- Maintain a recovery runbook for restoring database then validating file-object references.
- Run a weekly backup-monitoring check and alert on failure.

### 9.4 Observability

- Generate a request/correlation ID at the edge and pass it through API, OCR, generation, and audit logs.
- Produce structured JSON logs with event name, duration, outcome, entity IDs, and no raw sensitive data.
- Record metrics: login latency, API latency/error rate, OCR latency/success/validation error rate, report generation latency/failure rate, storage failures, and number of drafts awaiting review.
- Expose `/health/live` (process alive) and `/health/ready` (database/storage configured/reachable) without secrets.

---

## 10. Incremental delivery plan for a three-developer team

### Phase 0 — Discovery and foundations (days 1–3)

**Deliverable:** an approved implementation baseline, not application features.

1. Hold a 60–90 minute school workshop and answer every decision in section 1.4.
2. Collect/redact representative register images and the actual official `.xlsx` template(s).
3. Create `docs/decision-log.md`, enter all confirmed policies, owners, dates, and unresolved blockers.
4. Perform OCR and LibreOffice/PDF generation spikes using fixtures; publish measured results and provider selection.
5. Create repository, branch protection, issue labels, `.editorconfig`, `.gitignore`, LICENSE, README, `CONTRIBUTING.md`, and `SECURITY.md`.
6. Create local Docker Compose with web, API, PostgreSQL, Azurite/local storage emulator if used, and a mail sink only if password reset email is later enabled.
7. Add CI jobs: web typecheck/lint/test/build; API format/lint/type/test; migration test; dependency/secret scan.
8. Define OpenAPI conventions and create an API contract review checklist.

**Exit gate:** the team can run the complete empty skeleton locally with one command; real template and image fixtures are available; policy decisions that affect schema/calculations are approved.

### Phase 1 — Identity, shell, and academic master data (days 4–10)

**Developer A (backend):** settings, database session, migrations, `users`, auth tokens, RBAC dependency, audit middleware, class/section/session/subject/student/exam/exam-subject CRUD.

**Developer B (frontend):** application shell, login/logout, protected layouts, role-aware navigation, API client/error handling, dashboard shells, master-data list/form components.

**Developer C (quality/infra + feature support):** Docker/CI, seed command, API integration tests, Playwright auth flow, accessibility baseline, fixture anonymization, deployment skeleton.

Detailed task order:

1. Create settings model and `.env.example`; fail fast for missing production secrets.
2. Implement initial migrations and seed data.
3. Implement password hashing, login, refresh, logout/revocation, `me`, role checks, and login audit events.
4. Write auth unit/API tests including expired/revoked tokens and role denial.
5. Implement admin CRUD with archive behavior and referential-integrity error messages.
6. Build admin forms with client validation matching API schema; add pagination/filtering for students.
7. Add teacher-to-class assignment check and test access against assigned/unassigned class data.
8. Create dashboards with empty, loading, error, and populated states.

**Exit gate:** an admin can configure a full academic roster and exam; a teacher can sign in and access only assigned data; all endpoints are documented in OpenAPI and tested.

### Phase 2 — Upload, OCR draft, and HITL checkpoint 1 (days 11–18)

**Developer A:** storage adapter, upload metadata, OCR provider adapter/spike result, batch state machine, draft persistence, matching/validation services.

**Developer B:** result setup wizard, resilient image uploader, processing view, side-by-side OCR review grid, row/mark edit UI and accessibility.

**Developer C:** OCR adapter mocks, integration tests for state transitions, image-validation tests, register fixture quality matrix, performance measurements.

Detailed task order:

1. Create migrations/tables for batches, uploads, draft rows, and draft marks.
2. Add private storage paths and local storage adapter with the same interface as Azure Blob.
3. Build initiate/complete-upload APIs and image signature/size validation.
4. Build job status API and a deterministic mock OCR provider for development/tests.
5. Implement selected production OCR provider only after spike approval.
6. Normalize OCR output into rows and field confidences; preserve bounding boxes.
7. Implement deterministic student matching and blocking-warning classification.
8. Build review APIs with optimistic-concurrency/version handling so edits are not silently lost.
9. Build review UI: image viewer, row grid, confidence indicators, validation list, add/remove/reassign controls, save draft.
10. Implement the approval transaction from section 5.3 and final marks writes.
11. Test duplicate submissions, missing students, bad marks, unauthorized review, OCR failure, retry, refresh/reopen draft, and approval idempotency.

**Exit gate:** a teacher can upload fixture images, correct all extracted marks, see every validation issue, and approve exactly once to create final marks; no unapproved OCR value reaches `marks`.

### Phase 3 — Templates, calculations, and draft report generation (days 19–26)

**Developer A:** calculation service, template contract/schema validator, `openpyxl` generator, report-draft lifecycle.

**Developer B:** template picker, report draft generation state, read-only preview screen, controlled marks correction/regenerate experience.

**Developer C:** official-template fixture harness, workbook/render checks, calculation and API contract tests, manual Excel/LibreOffice compatibility review.

Detailed task order:

1. Implement policy configuration and pure calculation DTO/tests before touching workbook code.
2. Define JSON schema and admin mapping workflow; make validation errors actionable by sheet/cell/field.
3. Implement template upload, checksum, manifest storage, validation, activation, and archive endpoints/UI.
4. Implement workbook writer with only the mapping contract as authority.
5. Generate draft XLSX, integrity-check it, create a preview artifact, and persist source/template hashes.
6. Build template selection and draft generation UI with status polling and recoverable errors.
7. Build report preview with data summary, draft label, file preview, and return-to-marks action.
8. Mark drafts stale after marks/template changes; make stale state visible and block finalization.
9. Run the full template matrix for every proposed active template and fix defects before activation.

**Exit gate:** approved marks generate a correctly formatted, editable workbook from the official template and a read-only in-app preview; a data change makes the old draft impossible to finalize.

### Phase 4 — Finalization, download, history, PDF, and audit UI (days 27–32)

**Developer A:** immutable report promotion, versioning, signed downloads, optional PDF converter, history/audit APIs.

**Developer B:** finalization confirmation, report history/detail/download pages, admin audit log filters.

**Developer C:** end-to-end happy path and failure-path tests, PDF visual checks, security test pass, operational runbook review.

Detailed task order:

1. Implement finalization transaction, unique report version allocation, and supersession behavior.
2. Generate short-lived XLSX/PDF downloads only after permission check; log downloads.
3. Add PDF conversion after the Excel compatibility spike passes; otherwise ship PDF toggle disabled and clearly marked as deferred.
4. Create report history UI that identifies template/version, finalizer, status, timestamp, and downloadable formats.
5. Build audit search/filter UI and redaction-safe event presentation.
6. Test concurrency: two finalization requests, mark changes during finalization, storage failure, expired download, and unauthorized access.

**Exit gate:** finalization yields an immutable workbook/version; users can retrieve only authorized reports; audit history reconstructs every critical workflow transition.

### Phase 5 — Hardening, UAT, and production release (days 33–40)

1. Complete automated unit, integration, contract, browser E2E, accessibility, security, and template render test suites.
2. Run load tests against agreed realistic volume and compare measured values to PRD/SAD targets; document exceptions and capacity limits.
3. Provision Azure resources with least-privilege managed identities, Key Vault, private storage, PostgreSQL backup policy, monitoring, and alert routing.
4. Configure CI/CD: pull-request validation; staging deployment; production approval gate; migration backup/rollback procedure.
5. Execute a data restore drill, a storage recovery drill, and a report-generation smoke test in staging.
6. Conduct teacher UAT with real-but-sanitized scenarios; record every issue as pass/fail against acceptance criteria.
7. Produce admin guide, teacher quick-start guide, support runbook, incident contacts, and go-live checklist.
8. Release only when all P0/P1 defects are closed, UAT signs off, backups are verified, and an admin can produce/download a final report in production.

---

## 11. Test plan and acceptance criteria

### 11.1 Required automated test layers

| Layer | Required coverage |
|---|---|
| Unit | calculations, state transitions, validation, matching, authorization policy, template mapping parser |
| API integration | endpoint schemas, DB constraints, RBAC, audit writes, error/status codes, storage adapter mocking |
| Contract | OpenAPI snapshot/schema validation; web API client contracts |
| Component | forms, errors, disabled actions, review grid, keyboard navigation |
| E2E | teacher happy path, admin setup, failure/retry, stale draft, report finalization/download |
| Workbook/render | official-template matrix and visual/manual acceptance for each active template |
| Security | auth expiry/revocation, horizontal authorization, upload bypass, signed URL expiry, secret/log inspection |
| Performance | login, OCR, generation, and critical list-page targets on representative data |

### 11.2 End-to-end acceptance scenario

1. Admin creates session, class/section, subjects, 30 students, teacher assignment, exam, and exam subjects.
2. Teacher logs in, selects the assigned exam/class, uploads at least two valid register images, and starts OCR.
3. System stores images privately, reaches review state, and displays extracted rows beside their source image.
4. Teacher corrects a name, an unread mark, and a mismatched student; the UI highlights the changes.
5. Teacher cannot approve while a required mark is invalid or a row is unmatched.
6. After correction, teacher approves; final marks exist exactly once for each expected student/subject and audit entries exist.
7. Teacher selects a validated active template and generates a report draft.
8. Generated XLSX opens in Excel/LibreOffice; expected data, totals, percentage, result, rank, styles, and print layout are correct.
9. Teacher changes a source mark; the original draft becomes stale and cannot finalize.
10. Teacher regenerates, reviews, and finalizes; the system creates report version 1 with an immutable XLSX and optional PDF.
11. Teacher downloads the permitted report. An unassigned teacher receives a permission denial and never gets a usable URL.
12. Teacher corrects a mark through the authorized workflow, regenerates/finalizes version 2, and version 1 remains retrievable/auditable as superseded according to retention policy.

### 11.3 Release Definition of Done

- Every in-scope PRD item has a traceable implementation and acceptance test.
- Every API has authentication/authorization, validation, error contract, audit behavior, and tests.
- All migrations run from empty DB and upgrade cleanly in CI.
- The selected official template passes the full workbook matrix and human visual sign-off.
- No raw PII/secrets appear in frontend logs, backend logs, test reports, or repositories.
- OWASP-style authorization, input validation, and file-upload checks pass review.
- Production environment, monitoring, backups, restore drill, and rollback instructions are verified.
- Known limitations and deferred features are documented and accepted by the school.

---

## 12. Backlog order and handoff checklist

Create one ticket per numbered item below. A ticket is not complete until code, tests, API/UI documentation, migration (if needed), audit behavior (if mutation), and peer review are complete.

1. Confirm decisions and collect anonymized fixtures.
2. Bootstrap monorepo, Docker, linting, CI, configuration, and developer docs.
3. Create database baseline, migrations, seeds, and health endpoints.
4. Implement auth, sessions/tokens, RBAC, audit foundation, and login UI.
5. Implement academic sessions/classes/sections/subjects/students CRUD plus admin UI.
6. Implement teacher/class assignments and authorization tests.
7. Implement exams/exam-subject policies and result setup wizard.
8. Implement private storage adapter and secure upload initiation/completion.
9. Implement OCR batch state machine and deterministic test provider.
10. Integrate selected OCR provider and normalize output.
11. Implement OCR review, student matching, validation, and approval-to-marks transaction.
12. Implement calculation service and policy tests.
13. Implement template contract, validation/activation, and admin UI.
14. Implement workbook draft generation, integrity checking, and preview rendering.
15. Implement preview, controlled source correction, and stale-draft behavior.
16. Implement report finalization, object promotion, versions, downloads, and PDF if validated.
17. Implement report history and audit-log UI.
18. Complete full test suite, UAT, infrastructure, backup drill, monitoring, documentation, and go-live.

### Final handoff artifacts

- Source repository with reproducible local setup and CI/CD configuration.
- Alembic migration history and safe seed/import commands.
- `docs/decision-log.md`, API docs, data dictionary, and template mapping schema/examples.
- Teacher quick-start and admin operations guide.
- Deployment, backup/restore, incident, and rollback runbooks.
- Sanitized OCR/template fixture pack and automated test results.
- UAT sign-off record and release checklist.

---

## 13. Important implementation pitfalls to avoid

1. Do not save OCR results directly as official marks.
2. Do not use a generic spreadsheet library to overwrite an entire template sheet; write only mapped cells/rows and preserve the workbook.
3. Do not permit a stale preview to finalize after source data/template changes.
4. Do not overwrite final reports or regenerate them in place.
5. Do not store file binaries, passwords, access tokens, or signed URLs in PostgreSQL/audit logs.
6. Do not trust frontend role checks, frontend calculated totals, MIME types, or browser upload completion messages.
7. Do not infer marking/ranking policy from a sample Excel formula without school approval.
8. Do not make real register images part of source control or automated third-party test uploads.
9. Do not treat a workbook that saves successfully as visually correct; open/render it with the actual target software and inspect representative output.
10. Do not start multi-school abstractions, queues, analytics, or mobile work before the V1 release gates are met.

This plan is intentionally ordered so that the audit-safe academic data flow and the two human approval gates exist before OCR/report automation is allowed to affect final records.
