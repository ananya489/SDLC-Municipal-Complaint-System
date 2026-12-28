# Setup guide

1. Install Node.js 20 or newer and MongoDB Community Server.
2. From `code/`, run `npm install`.
3. Copy `.env.example` to `.env` and set `JWT_SECRET` and `MONGODB_URI`.
4. Run `npm run seed --workspace server`.
5. Run `npm run dev`.
6. Open `http://localhost:5173`.

Do not commit `.env` or real API keys. AI credentials are optional; without provider configuration the application uses an explicitly labelled local fallback heuristic.
