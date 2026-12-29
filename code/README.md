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

### Session 12: functional and performance tests

```powershell
npm run test:functional   # black-box and functional tests of the API
npm run test:regression   # the Session 11 unit and integration tests
npm run test:client       # page regression tests
npm run test:defects      # shows every open defect as a failure (expected until fixed)
npm run perf:load         # 10, 25 and 50 users, about 80 seconds
npm run perf:stress       # up to 800 users, login burst and rate limit, about 80 seconds
```

`npm test` runs everything except the performance tests. The performance tests start their own server and in-memory database, and save results in `tests/performance/results/`. Close other heavy programs first, because they change the timings.

Run these through `npm run`, not `npx vitest`; otherwise MongoDB (600 MB) may be downloaded again.

The findings are in `docs/MCMS_Session_12_Functional_and_Performance_Testing_Report.pdf`.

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
