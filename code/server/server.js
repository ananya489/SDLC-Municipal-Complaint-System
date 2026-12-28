import "dotenv/config";
import app from "./app.js";
import { connectDatabase } from "./config/db.js";

const port = process.env.PORT || 5000;
try {
  await connectDatabase(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/mcms");
  app.listen(port, () => console.log(`MCMS server listening on http://localhost:${port}`));
} catch (error) {
  console.error(`Database connection failed: ${error.message}`);
  process.exit(1);
}
