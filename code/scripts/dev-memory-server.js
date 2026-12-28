import "dotenv/config";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../server/app.js";
import { connectDatabase } from "../server/config/db.js";

const mongo = await MongoMemoryServer.create();
await connectDatabase(mongo.getUri());
const server = app.listen(process.env.PORT || 5000, () => {
  console.log(`MCMS in-memory API listening on http://localhost:${process.env.PORT || 5000}`);
});

const shutdown = async () => {
  await new Promise(resolve => server.close(resolve));
  await mongo.stop();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
