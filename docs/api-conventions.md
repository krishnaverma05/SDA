# API Conventions

- All public API endpoints live under `/api/v1`.
- JSON uses `snake_case`; timestamps are ISO-8601 UTC; resource identifiers are UUIDs.
- State-changing endpoints must authorize the actor, validate input, write an audit event, and use explicit action endpoints for lifecycle transitions.
- Expected error shape:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Safe user-facing explanation.",
    "field_errors": [],
    "request_id": "uuid"
  }
}
```

- Use `422` for input validation, `403` for authorization denial, `404` for unavailable resources, and `409` for stale or invalid state transitions.
