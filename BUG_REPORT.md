# Bug Report — User Management API

**API:** `ghcr.io/danielsilva-loanpro/sdet-interview-challenge:latest`  
**Spec reference:** `sdet_challenge_api.yml`  
**Date:** 2026-06-30  

## Test Failures vs Root Causes

The test suite contains **37 tests**, of which **11 fail**. These 11 failures map to **6 root cause bugs**. A single bug can trigger multiple test failures because each test covers a specific scenario independently.

| Bug | Tests failing because of it |
|---|---|
| BUG-01 — GET returns 500 instead of 404 | `404 — user not found`, `404 — deleted user not retrievable`, `204 — deleted user no longer retrievable`, `user created in dev is not visible in prod`, `user created in prod is not visible in dev` |
| BUG-02 — DELETE no auth enforcement (dev only) | `401 — missing Authentication header`, `401 — wrong Authentication token`, `401 — empty Authentication token` |
| BUG-03 — POST duplicate email returns 500 | `409 — duplicate email returns conflict` |
| BUG-04 — POST invalid email not validated | `400 — invalid email format` |
| BUG-05 — PUT does not remove old email | `200 — updates email successfully and old email is gone` |
| BUG-06 — PUT allows duplicate email | `409 — updating email to one that already exists` |

---

## BUG-01 — GET `/users/:email` returns 500 instead of 404 when user does not exist

**Endpoint:** `GET /{env}/users/{email}`  
**Environments affected:** `dev`, `prod`  
**Severity:** High

### Expected (per spec)
```
HTTP 404
{ "error": "User not found" }
```

### Actual
```
HTTP 500
{ "error": "Internal server error" }
```

### Steps to reproduce
```bash
curl http://localhost:3000/dev/users/nobody@example.com
```

### Impact
Any caller that checks for 404 to detect a missing user will instead receive 500, making error handling impossible. This also masks environment isolation — since prod correctly lacks users created in dev, every cross-environment lookup appears as a server crash instead of the expected "not found."

---

## BUG-02 — DELETE `/users/:email` does not enforce authentication in `dev`

**Endpoint:** `DELETE /{env}/users/{email}`  
**Environments affected:** `dev` only (`prod` correctly returns 401)  
**Severity:** Critical

### Expected (per spec)
The `Authentication` header is required in both environments. Requests without it, or with an incorrect token, must return:
```
HTTP 401
{ "error": "..." }
```

### Actual (`dev` environment)
- **Missing `Authentication` header** → `HTTP 204` (user is deleted)
- **Wrong token value** → `HTTP 404` (treated as "user not found", not an auth error)
- **Empty token** → `HTTP 204` (user is deleted)

```bash
# Deletes without any token in dev — should return 401
curl -X DELETE http://localhost:3000/dev/users/jane@example.com
```

`prod` correctly enforces the auth check — this is a **dev-only regression**.

### Impact
In the `dev` environment, any user can be deleted without credentials, completely bypassing the access control documented in the spec.

---

## BUG-03 — POST `/users` returns 500 instead of 409 for duplicate email

**Endpoint:** `POST /{env}/users`  
**Environments affected:** `dev`, `prod`  
**Severity:** High

### Expected (per spec)
```
HTTP 409
{ "error": "..." }
```

### Actual
```
HTTP 500
{ "error": "Internal server error" }
```

### Steps to reproduce
```bash
curl -X POST http://localhost:3000/dev/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane","email":"jane@example.com","age":30}'

# Second request with the same email:
curl -X POST http://localhost:3000/dev/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane","email":"jane@example.com","age":30}'
```

### Impact
Clients cannot distinguish between a true server error and a duplicate-key situation. The server also crashes internally rather than handling the conflict gracefully.

---

## BUG-04 — POST `/users` does not validate email format — different failures per environment

**Endpoint:** `POST /{env}/users`  
**Environments affected:** `dev` and `prod` (different incorrect behavior in each)  
**Severity:** Medium

### Expected (per spec)
The `email` field must be a valid email (`format: email`). An invalid value should return:
```
HTTP 400
{ "error": "..." }
```

### Actual
| Environment | Status | Body |
|---|---|---|
| `dev` | `500` | `{"error": "Internal server error"}` |
| `prod` | `201` | User created with the invalid email |

```bash
# dev — crashes
curl -X POST http://localhost:3000/dev/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","email":"not-an-email","age":25}'

# prod — silently accepts the invalid email
curl -X POST http://localhost:3000/prod/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","email":"not-an-email","age":25}'
```

### Impact
Email format validation is missing in both environments but fails differently: `dev` crashes with a 500 while `prod` silently stores invalid data, corrupting the dataset. Neither returns the expected 400.

---

## BUG-05 — PUT `/users/:email` does not remove the old record when email is changed

**Endpoint:** `PUT /{env}/users/{email}`  
**Environments affected:** `dev`, `prod`  
**Severity:** High

### Expected (per spec)
After a successful update that changes the email, the old email should no longer be addressable:
```
GET /dev/users/{old_email}  →  HTTP 404
```

### Actual
The old email continues to return `HTTP 200` with the original user data. Both the old and new email address now resolve to (possibly duplicated) records.

### Steps to reproduce
```bash
# Create user
curl -X POST http://localhost:3000/dev/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane","email":"old@example.com","age":30}'

# Update email
curl -X PUT http://localhost:3000/dev/users/old@example.com \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane","email":"new@example.com","age":30}'

# Old email still works — should be 404
curl http://localhost:3000/dev/users/old@example.com
```

### Impact
The data store ends up in an inconsistent state with ghost records. `GET /users` lists duplicate entries and the uniqueness invariant of `email` as a primary key is broken.

---

## BUG-06 — PUT `/users/:email` allows updating to an already-existing email without returning 409

**Endpoint:** `PUT /{env}/users/{email}`  
**Environments affected:** `dev`, `prod`  
**Severity:** High

### Expected (per spec)
If the new email in the request body is already taken by another user, the response must be:
```
HTTP 409
{ "error": "..." }
```

### Actual
`HTTP 200` — the update succeeds and two users now share the same email, violating the primary-key uniqueness constraint.

### Steps to reproduce
```bash
# Create userA and userB
curl -X POST http://localhost:3000/dev/users -H "Content-Type: application/json" \
  -d '{"name":"UserA","email":"a@example.com","age":25}'
curl -X POST http://localhost:3000/dev/users -H "Content-Type: application/json" \
  -d '{"name":"UserB","email":"b@example.com","age":30}'

# Update userB's email to userA's email — should return 409
curl -X PUT http://localhost:3000/dev/users/b@example.com \
  -H "Content-Type: application/json" \
  -d '{"name":"UserB","email":"a@example.com","age":30}'
```

### Impact
Combined with BUG-05, repeated PUT calls can produce multiple records sharing the same email, making the user list inconsistent and GET-by-email non-deterministic.

---

## Summary

| ID | Endpoint | Issue | Expected | Actual | Severity |
|----|----------|-------|----------|--------|----------|
| BUG-01 | `GET /users/:email` | Missing user | 404 | 500 | High |
| BUG-02 | `DELETE /users/:email` | No auth enforcement (`dev` only) | 401 | 204 (no token) / 404 (wrong token) | Critical |
| BUG-03 | `POST /users` | Duplicate email | 409 | 500 | High |
| BUG-04 | `POST /users` | Invalid email format (`dev`→500, `prod`→201) | 400 | varies by env | Medium |
| BUG-05 | `PUT /users/:email` | Old email not removed after update | 404 on old | 200 on old | High |
| BUG-06 | `PUT /users/:email` | No conflict on duplicate email | 409 | 200 | High |
