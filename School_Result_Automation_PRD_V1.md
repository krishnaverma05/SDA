# Product Requirements Document (PRD)

# School Result Automation System (SRAS)

**Version:** 1.0\
**Document Status:** Draft -- Version 1\
**Prepared By:** Project Team\
**Team Size:** 3 Developers\
**Project Type:** Web-based School Result Automation Platform

------------------------------------------------------------------------

# 1. Executive Summary

The School Result Automation System (SRAS) is a web-based platform
designed to eliminate the manual and repetitive work involved in
preparing school examination results.

Today, teachers spend a considerable amount of time manually
transferring marks from handwritten registers into Excel sheets,
checking calculations, formatting results, arranging rankings, and
preparing printable reports.

The objective of this project is to automate this entire process while
ensuring that teachers always remain in control of the final output.

Rather than replacing teachers, the system assists them by automating
repetitive tasks and requiring approval at critical stages through
Human-in-the-Loop (HITL) verification.

The final deliverable will always be an editable Excel workbook
generated according to the school's official result template.

------------------------------------------------------------------------

# 2. Vision

To build a simple, reliable, teacher-friendly result management platform
that significantly reduces manual effort while maintaining complete
human oversight and ensuring accurate academic records.

------------------------------------------------------------------------

# 3. Problem Statement

Current result preparation is largely manual.

Teachers typically:

-   Check answer sheets
-   Record marks in registers
-   Manually type marks into Excel
-   Calculate totals
-   Calculate percentages
-   Prepare rankings
-   Create printable reports
-   Verify everything manually

This workflow consumes significant time and is prone to:

-   Typing errors
-   Formula mistakes
-   Incorrect rankings
-   Duplicate entries
-   Missing student data
-   Incorrect formatting
-   High paper usage

The existing process also delays result publication and diverts teachers
from their primary responsibility---teaching.

------------------------------------------------------------------------

# 4. Proposed Solution

Develop a web application that automates the complete result preparation
workflow.

The platform will allow teachers to:

1.  Upload images of handwritten mark registers.
2.  Automatically extract marks using OCR.
3.  Verify extracted data.
4.  Correct OCR mistakes.
5.  Approve verified data.
6.  Select the school's predefined Excel template.
7.  Automatically populate the template.
8.  Preview the final result.
9.  Make last-minute edits.
10. Approve the final version.
11. Generate an editable Excel workbook.
12. Optionally export PDF copies.
13. Store reports securely for future access.

------------------------------------------------------------------------

# 5. Project Goals

## Primary Goals

-   Reduce manual data entry by over 90%
-   Generate school-approved Excel sheets automatically
-   Maintain high data accuracy
-   Reduce teacher workload
-   Reduce paper consumption
-   Maintain historical records digitally

## Secondary Goals

-   Improve consistency
-   Improve accessibility
-   Minimize repetitive work
-   Reduce operational costs
-   Standardize report generation

------------------------------------------------------------------------

# 6. Target Users

## Primary Users

### Teachers

Responsibilities:

-   Upload mark sheets
-   Verify OCR
-   Edit mistakes
-   Generate results
-   Download Excel files

### School Administrator

Responsibilities:

-   Manage users
-   Manage classes
-   Manage subjects
-   Manage templates
-   View audit logs
-   Configure academic sessions

------------------------------------------------------------------------

# 7. Version 1 Scope

Version 1 is intentionally limited to a **single-school deployment**.

No multi-school functionality will be included.

The focus is to deliver a stable and reliable solution before
introducing additional complexity.

------------------------------------------------------------------------

# 8. In Scope

-   Teacher Login
-   Admin Login
-   OCR Image Upload
-   OCR Processing
-   OCR Verification
-   Manual Editing
-   Student Management
-   Class Management
-   Subject Management
-   Examination Management
-   Excel Template Selection
-   Automatic Excel Generation
-   Result Preview
-   Final Human Approval
-   Download Excel
-   Optional PDF Export
-   Result History
-   Audit Logs
-   Secure Storage

------------------------------------------------------------------------

# 9. Out of Scope (Version 1)

-   Parent Portal
-   Student Portal
-   SMS Notifications
-   Email Notifications
-   Attendance Management
-   Fee Management
-   Timetable
-   Homework Module
-   Multi-School Management
-   Mobile Application
-   AI Analytics
-   Student Performance Prediction

------------------------------------------------------------------------

# 10. Design Principles

-   Teacher-first design
-   Minimal learning curve
-   Clean interface
-   Large buttons
-   Minimal text
-   No technical jargon
-   Guided workflow
-   One task per screen
-   Clear navigation
-   Simple error messages

The application should require almost no formal training.

------------------------------------------------------------------------

# 11. User Journey

1.  Teacher logs in.
2.  Selects examination.
3.  Uploads register images.
4.  OCR extracts student data.

## Human-in-the-Loop Checkpoint 1

Teacher reviews OCR output, edits if necessary, and clicks **Proceed**.

5.  Verified data is stored.
6.  Teacher selects school-approved Excel template.
7.  System generates complete Excel workbook.

## Human-in-the-Loop Checkpoint 2

Teacher reviews the Excel preview, makes corrections if required, and
clicks **Finalize Result**.

8.  System generates editable Excel and optional PDF.
9.  Reports are stored securely.
10. Teacher downloads reports.

------------------------------------------------------------------------

# 12. Human-in-the-Loop

## HITL 1 -- OCR Verification

Mandatory review of OCR output before data enters the database.

## HITL 2 -- Final Report Verification

Mandatory review of generated Excel before finalization.

------------------------------------------------------------------------

# 13. Functional Requirements

-   Authentication
-   OCR Processing
-   Verification Module
-   Student Management
-   Examination Management
-   Marks Management
-   Template Management
-   Report Generation
-   Storage
-   Audit Logging

------------------------------------------------------------------------

# 14. Non-Functional Requirements

-   Fast response times
-   Secure authentication
-   Daily backups
-   High availability
-   Modular architecture
-   Easy maintenance

------------------------------------------------------------------------

# 15. Business Rules

-   OCR output requires approval.
-   Final reports require approval.
-   Excel is the primary output.
-   Every action is auditable.

------------------------------------------------------------------------

# 16. Success Metrics

-   90% reduction in manual work
-   High OCR-assisted accuracy
-   Faster report generation
-   High teacher adoption

------------------------------------------------------------------------

# 17. Assumptions

-   Internet connectivity
-   Clear uploaded images
-   Standardized Excel templates

------------------------------------------------------------------------

# 18. Constraints

-   Single-school deployment
-   Desktop-first
-   Web application

------------------------------------------------------------------------

# 19. Risks

-   OCR inaccuracies
-   User errors
-   Data loss
-   Performance bottlenecks

Mitigations include mandatory verification, backups, validation rules,
and optimized architecture.

------------------------------------------------------------------------

# 20. Future Roadmap

-   Multi-school support
-   Parent portal
-   Student portal
-   Mobile app
-   AI analytics
-   ERP integration

------------------------------------------------------------------------

# 21. Guiding Philosophy

The platform is designed to assist teachers---not replace them. Every
critical academic decision remains under human control through mandatory
Human-in-the-Loop verification, while repetitive administrative work is
automated.
