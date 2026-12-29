/*
Server process for perf-test.js: the real MCMS app on an in-memory MongoDB with seeded data.
Started by perf-test.js; not meant to be run by hand.
*/
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../../server/app.js";
import { connectDatabase } from "../../server/config/db.js";
import User from "../../server/models/User.js";
import Department from "../../server/models/Department.js";
import Complaint, { COMPLAINT_STATUSES } from "../../server/models/Complaint.js";

const CITIZENS = 100;
const PASSWORD = "Password@123";
const CATEGORIES = ["Garbage", "Road", "Water", "Drainage", "Street Light", "Other"];

/* Trust X-Forwarded-For so that virtual users can come from different addresses, as real citizens do.
   Without this every request counts against one address and the 300-request limit ends the test. */
app.set("trust proxy", 1);

const mongo = await MongoMemoryServer.create();
await connectDatabase(mongo.getUri());
await Promise.all([User.init(), Complaint.init()]);
const passwordHash = await bcrypt.hash(PASSWORD, 12); // same cost as the application
const department = await Department.create({ name: "Sanitation" });
const officer = await User.create({ name: "Officer", email: "officer@perf.local", passwordHash, role: "Municipal Officer", department: department._id });
const citizens = await User.insertMany(Array.from({ length: CITIZENS }, (_, i) => (
  { name: `Citizen ${i}`, email: `citizen${i}@perf.local`, passwordHash, role: "Citizen" })));

let seeded = 0;
async function seedTo(total) {
  const batch = [];
  for (; seeded < total; seeded++) {
    batch.push({
      complaintId: `MCMS-PERF-${seeded}`, title: `Complaint ${seeded}`, description: "Bin not emptied for a week. ".repeat(5),
      category: CATEGORIES[seeded % 6], location: `Ward ${seeded % 20}`, citizen: citizens[seeded % CITIZENS]._id,
      department: department._id, status: COMPLAINT_STATUSES[seeded % COMPLAINT_STATUSES.length]
    });
  }
  if (batch.length) await Complaint.insertMany(batch);
}

const server = app.listen(0, "127.0.0.1", () => process.send({
  port: server.address().port, officer: officer.email, citizens: citizens.map(c => c.email), password: PASSWORD
}));
process.on("message", async message => {
  if (message.seedTo) { await seedTo(message.seedTo); process.send({ seeded }); }
  if (message.stats) process.send({ rssMb: Math.round(process.memoryUsage().rss / 1048576) });
  if (message.stop) { server.closeAllConnections(); server.close(); await mongoose.disconnect(); await mongo.stop(); process.exit(0); }
});
