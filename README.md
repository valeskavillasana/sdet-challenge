# User Management API — E2E Test Suite

End-to-end tests for the User Management API, built with [Playwright](https://playwright.dev/) and TypeScript.

## Prerequisites

- [Node.js](https://nodejs.org/) v18+
- [Docker](https://docs.docker.com/get-docker/) installed and running

## Setup

```bash
npm install
npx playwright install --with-deps chromium
```

## Run the API

```bash
docker run -d -p 3000:3000 ghcr.io/danielsilva-loanpro/sdet-interview-challenge:latest
```

## Run the Tests

```bash
# dev environment
npm run test:dev

# prod environment
npm run test:prod
```

## View the Report

```bash
npm run test:report
```

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `BASE_URL` | `http://localhost:3000` | API base URL |
| `ENVIRONMENT` | `dev` | Target environment (`dev` or `prod`) |
| `AUTH_TOKEN` | `mysecrettoken` | Auth token for protected endpoints |

## Project Structure

```
tests/
├── helpers.ts            # Constants, shared types and request helpers
├── list-users.spec.ts    # GET /users
├── create-user.spec.ts   # POST /users
├── get-user.spec.ts      # GET /users/:email
├── update-user.spec.ts   # PUT /users/:email
├── delete-user.spec.ts   # DELETE /users/:email
└── environments.spec.ts  # dev/prod isolation
```

## CI/CD

The GitHub Actions workflow (`.github/workflows/e2e-tests.yml`) runs the test suite against both `dev` and `prod` in parallel on every push. Jobs are configured with `continue-on-error: true` so a failure in one environment does not block the other.

Some tests are expected to fail because they expose bugs in the API — see [BUG_REPORT.md](BUG_REPORT.md) for details.
