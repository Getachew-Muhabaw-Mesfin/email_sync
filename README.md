# Email Sync API Endpoint

Triggers an asynchronous email synchronization job for a user.  
The request returns immediately with a job ID. The actual email fetching runs in the background, with automatic retries and idempotency.

**Endpoint:** `http://localhost:5000/api/v1/trigger-sync` (local).

---

### Headers

| Header              | Required | Description                                                                               |
| ------------------- | -------- | ----------------------------------------------------------------------------------------- |
| `x-idempotency-key` | ✅ Yes   | Unique key for this sync request (e.g., UUID, timestamp+userId). Prevents duplicate jobs. |
| `Content-Type`      | ✅ Yes   | Must be `application/json`                                                                |

---

### Request Body

```json
{
  "userId": "string (required)",
  "provider": "GMAIL | OUTLOOK | YAHOO | OTHER",
  "options": {
    "fullSync": false, // optional, default false
    "daysToLookBack": 7 // optional, 1-90, ignored if fullSync=true
  }
}
```

### Example

This is sample Request

```json
{
  "userId": "1235673723595",
  "provider": "GMAIL",
  "options": {
    "fullSync": true,
    "daysToLookBack": 7
  }
}
```

### Response

The job was created (or already exists). The sync will be processed asynchronously.

```json
{
  "id": "clx8k3h4i0000v8s7d8a2b1c",
  "userId": "1234567890",
  "idempotencyKey": "1235673723595",
  "status": "PENDING",
  "provider": "GMAIL",
  "attempts": 0,
  "maxAttempts": 3,
  "nextRunAt": "2026-03-29T10:00:00.000Z",
  "payload": {
    "fullSync": true,
    "daysToLookBack": 7
  },
  "createdAt": "2026-03-29T10:00:00.000Z",
  "updatedAt": "2026-03-29T10:00:00.000Z"
}
```

## How It Works (Async Reliability)

| Step                       | Description                                                                                                                                                                                                                                                         |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Request arrives         | The `x-idempotency-key` header is required.                                                                                                                                                                                                                         |
| 2. Idempotent job creation | The system uses `prisma.upsert()` on the `idempotencyKey`. If a job with that key already exists, it is returned immediately (no duplicate).                                                                                                                        |
| 3. Immediate response      | HTTP 202 Accepted + job object. The client does **not** wait for emails to be fetched.                                                                                                                                                                              |
| 4. Background worker       | Every 5 seconds, a worker picks up `PENDING` jobs whose `nextRunAt` time has arrived.                                                                                                                                                                               |
| 5. Email sync              | The worker calls the real Gmail API (or another provider) to fetch emails according to the `options`.                                                                                                                                                               |
| 6. Success                 | Job status becomes `COMPLETED`.                                                                                                                                                                                                                                     |
| 7. Failure & retry         | If the API call fails, the worker increments `attempts`. If `attempts < maxAttempts` (default 3), the job returns to `PENDING` with a new `nextRunAt` calculated by **exponential backoff** (2^attempts seconds). After the final failure, status becomes `FAILED`. |

## Some Additional considerations

- **Helmet** – Sets secure HTTP headers (XSS protection, CSP, HSTS, etc.) to mitigate common web vulnerabilities.
- **Compression** – Gzips responses, reducing bandwidth and improving load times.
- **API Versioning** – Routes are prefixed with `/api/v1`, allowing future versions (e.g., `/api/v2`) without breaking existing clients.
- **CORS** – Restricts API access to trusted origins (production) or allows all in development.
- **Request Logging** – Morgan logs requests (combined format in production, dev format locally).
- **Graceful Shutdown** – Handles SIGINT/SIGTERM, stops worker, and closes DB connections cleanly.
- **Header Removal** – Removes `Server`, `X-Powered-By`, `Via`, `Alt-Svc` to reduce fingerprinting.

## 🚀 How to run

### 1. Create Database

- Create a PostgreSQL database locally or using any provider
- Copy the database connection URL

---

### 2. Setup Environment Variables

- Create a `.env` file in the root of the project
- Copy values from `.env.example` and update them

  ```
  npm install
  ```


### 3. Run Prisma (Migrations)

```
npm run prisma
```

Then select:

- **Apply migration** → to apply existing migrations
- **Create migration** → to create a new one (you will be asked for a migration name)

### 4. Run Development Server

```
npm run dev
```

- Runs the project using nodemon
- Auto-restarts on file changes


### 5. Build & Run in Production

```
npm run build
```

- Compiles TypeScript → JavaScript (`dist/` folder)

  npm run start

- Runs compiled code from `dist/`
