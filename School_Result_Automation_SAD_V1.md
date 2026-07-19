# System Architecture Document (SAD)

# School Result Automation System (SRAS)

**Version:** 1.0\
**Status:** Draft -- Version 1\
**Related Document:** Product Requirements Document (PRD)

------------------------------------------------------------------------

# 1. Purpose

This document defines the technical architecture for Version 1 of the
School Result Automation System (SRAS). It translates the business
requirements in the PRD into an implementation-ready technical
blueprint.

Version 1 targets a **single-school deployment** with an architecture
that is modular, maintainable, secure, and extensible.

------------------------------------------------------------------------

# 2. Architectural Goals

-   Simple teacher-first workflow
-   High reliability
-   Human-in-the-Loop approvals
-   Secure Role based access to data
-   Modular services
-   Editable Excel as the primary output
-   Secure data storage
-   Easy future scalability

------------------------------------------------------------------------

# 3. High-Level Architecture

    Teacher
       │
       ▼
    React / Next.js Frontend
       │
    HTTPS REST API
       │
    FastAPI Backend
       │
    ├── Role based Authentication
    ├── OCR Processing
    ├── Verification Engine
    ├── Academic Management
    ├── Excel Generation Engine
    ├── Report Engine
    └── Audit Service
       │
       ├── PostgreSQL
       └── Object Storage

------------------------------------------------------------------------

# 4. Core Components

## Frontend

Responsibilities:

-   Role based Authentication
-   Upload images
-   OCR verification UI
-   Final Excel review
-   Report downloads
-   Dashboard

Recommended Stack:

-   React / Next.js
-   TypeScript
-   Tailwind CSS
-   React Query
-   React Hook Form

------------------------------------------------------------------------

## Backend

Responsibilities:

-   Business logic
-   Role Based Authentication
-   Validation
-   API layer
-   Report generation
-   Audit logging

Recommended Stack:

-   FastAPI
-   SQLAlchemy
-   Alembic
-   Pydantic
-   Uvicorn

------------------------------------------------------------------------

## Database

Recommended:

-   PostgreSQL

Stores:

-   Users
-   Teachers
-   Students
-   Classes
-   Subjects
-   Exams
-   Marks
-   OCR drafts
-   Reports
-   Audit logs

------------------------------------------------------------------------

## File Storage

Store outside the database:

-   Uploaded images
-   Excel files
-   PDF reports
-   Templates

Recommended:

-   Azure Blob Storage (preferred)
-   AWS S3 (alternative)

------------------------------------------------------------------------

# 5. End-to-End Workflow

1.  Teacher logs in.
2.  Selects examination.
3.  Uploads handwritten mark register images.
4.  Backend stores original images.
5.  OCR extracts structured data.
6.  OCR results stored as draft.
7.  **Human-in-the-Loop Checkpoint 1**:
    -   Side-by-side image and extracted data
    -   Inline editing
    -   Validation warnings
    -   Mandatory approval
8.  Verified data committed to final tables.
9.  Teacher selects Excel template.
10. Excel engine maps data into template.
11. Preview generated workbook.
12. **Human-in-the-Loop Checkpoint 2**:

-   Verify calculations
-   Verify formatting
-   Edit if required
-   Mandatory approval

13. Final Excel generated.
14. Optional PDF generated.
15. Reports stored.
16. Teacher downloads reports.

------------------------------------------------------------------------

# 6. Human-in-the-Loop Design

## Checkpoint 1

Purpose: Prevent OCR mistakes entering the academic records.

Output: Verified marks only.

------------------------------------------------------------------------

## Checkpoint 2

Purpose: Prevent incorrect reports from being finalized.

Output: Approved Excel workbook.

------------------------------------------------------------------------

# 7. Database Architecture

Primary entities:

-   Users
-   Teachers
-   Students
-   Classes
-   Sections
-   Subjects
-   Exams
-   OCR Uploads
-   OCR Draft Data
-   Marks
-   Templates
-   Reports
-   Audit Logs

Relationships:

-   One Teacher → Many Uploads
-   One Class → Many Students
-   One Student → Many Marks
-   One Exam → Many Marks
-   One Template → Many Reports

------------------------------------------------------------------------

# 8. API Architecture

Modules:

-   Role Based Authentication
-   OCR
-   Verification
-   Students
-   Classes
-   Subjects
-   Exams
-   Marks
-   Templates
-   Reports
-   Audit

REST principles:

-   Stateless
-   JSON payloads
-   JWT authentication
-   Versioned endpoints (/api/v1)

------------------------------------------------------------------------

# 9. Security

-   HTTPS everywhere
-   Password hashing (bcrypt/Argon2)
-   JWT access tokens
-   Role-based authorization
-   Audit logging
-   Input validation
-   SQL injection protection via ORM

------------------------------------------------------------------------

# 10. Performance

Targets:

-   Login \< 2 sec
-   OCR \< 15 sec
-   Excel generation \< 10 sec
-   UI response \< 2 sec

------------------------------------------------------------------------

# 11. Deployment

Preferred Cloud:

-   Azure

Components:

-   Frontend: Static Web App
-   Backend: Azure App Service
-   Database: Azure Database for PostgreSQL
-   Storage: Azure Blob Storage

Development:

-   Docker
-   GitHub
-   GitHub Actions CI/CD

------------------------------------------------------------------------

# 12. Logging & Monitoring

-   Application logs
-   API logs
-   Error logs
-   Audit logs
-   Health checks
-   Backup monitoring

Recommended:

-   Azure Monitor
-   Application Insights

------------------------------------------------------------------------

# 13. Error Handling

Examples:

-   OCR failure
-   Invalid image
-   Missing marks
-   Duplicate student
-   Invalid template
-   Database connection failure

Each error should provide user-friendly messages and detailed server
logs.

------------------------------------------------------------------------

# 14. Scalability Strategy

Version 1 focuses on one school.

Future enhancements:

-   Multi-school tenancy
-   Horizontal backend scaling
-   Load balancing
-   Redis caching
-   Background workers
-   Queue-based OCR processing

------------------------------------------------------------------------

# 15. Development Roadmap

Phase 1: - Authentication - Database - Student management

Phase 2: - OCR - Verification

Phase 3: - Excel generation

Phase 4: - Reports - Storage

Phase 5: - Testing - Deployment

------------------------------------------------------------------------

# 16. Technology Stack

Frontend: - React / Next.js - TypeScript - Tailwind CSS

Backend: - FastAPI - Python

Database: - PostgreSQL

Storage: - Azure Blob Storage

Authentication: - JWT

Version Control: - Git + GitHub

Deployment: - Docker - GitHub Actions - Azure

------------------------------------------------------------------------

# 17. Architecture Principles

-   Keep business logic in backend
-   Never trust OCR without approval
-   Never overwrite finalized reports
-   Store files outside the database
-   Keep APIs modular
-   Design for maintainability
-   Prioritize usability for teachers
