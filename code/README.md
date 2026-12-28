# Municipal Complaint Management System (MCMS)

This directory contains the complete JavaScript implementation. The root `docs/`, `images/`, and `README.md` remain unchanged.

## Technology stack

- React 19, React Router, Axios, Vite, CSS
- Node.js, Express 5
- MongoDB and Mongoose
- JWT and bcrypt
- Multer for evidence uploads
- Vitest and Supertest

## Setup

```powershell
cd code
copy .env.example .env
npm install
npm run seed --workspace server
npm run dev
```

MongoDB must be available at `MONGODB_URI`. The demo seed creates:

- `citizen@mcms.local`
- `officer@mcms.local`
- `worker@mcms.local`
- `admin@mcms.local`

Password for every demo account: `Demo@123`.

## Build and run

```powershell
npm run build
npm start
```

The frontend development server is at `http://localhost:5173`; the API is at `http://localhost:5000`.

## Tests

```powershell
npm run test:unit
npm run test:integration
npm test
```

Integration tests use `mongodb-memory-server`, so they do not require a local MongoDB instance.

## Load test

Start the server, then run:

```powershell
npm run load:test
```

Optional environment variables:

```powershell
$env:LOAD_URL="http://localhost:5000/api/health"
$env:LOAD_REQUESTS="250"
npm run load:test
```
