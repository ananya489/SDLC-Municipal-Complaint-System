import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDatabase } from "../config/db.js";
import User from "../models/User.js";
import Department from "../models/Department.js";
import Complaint from "../models/Complaint.js";
import StatusHistory from "../models/StatusHistory.js";
import Notification from "../models/Notification.js";

await connectDatabase(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/mcms");
await Promise.all([Notification.deleteMany({}), StatusHistory.deleteMany({}), Complaint.deleteMany({}), User.deleteMany({}), Department.deleteMany({})]);

const departments = await Department.insertMany([
  { name: "Sanitation", description: "Garbage and public cleanliness" },
  { name: "Roads", description: "Road and pavement maintenance" },
  { name: "Water Supply", description: "Water and pipeline services" },
  { name: "Drainage", description: "Stormwater and sewer maintenance" },
  { name: "Electrical", description: "Street lighting and electrical infrastructure" }
]);

const passwordHash = await bcrypt.hash("Demo@123", 12);
const users = await User.insertMany([
  { name: "Demo Citizen", email: "citizen@mcms.local", phone: "9000000001", address: "Civic Ward 1", passwordHash, role: "Citizen" },
  { name: "Demo Municipal Officer", email: "officer@mcms.local", phone: "9000000002", passwordHash, role: "Municipal Officer", department: departments[0]._id },
  { name: "Demo Field Worker", email: "worker@mcms.local", phone: "9000000003", passwordHash, role: "Field Worker", department: departments[0]._id },
  { name: "Demo Administrator", email: "admin@mcms.local", phone: "9000000004", passwordHash, role: "Administrator" }
]);

const complaint = await Complaint.create({
  complaintId: "MCMS-DEMO-100001",
  title: "Garbage accumulation near main road",
  description: "Demo complaint: garbage has not been collected for several days.",
  category: "Garbage",
  location: "Ward 1, Main Road",
  citizen: users[0]._id,
  department: departments[0]._id,
  assignedWorker: users[2]._id,
  status: "Assigned",
  priority: "High",
  deadline: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)
});
await StatusHistory.create([
  { complaint: complaint._id, previousStatus: "Submitted", newStatus: "Submitted", updatedBy: users[0]._id, remarks: "Demo complaint submitted" },
  { complaint: complaint._id, previousStatus: "Submitted", newStatus: "Under Review", updatedBy: users[1]._id, remarks: "Demo review started" },
  { complaint: complaint._id, previousStatus: "Under Review", newStatus: "Verified", updatedBy: users[1]._id, remarks: "Demo complaint verified" },
  { complaint: complaint._id, previousStatus: "Verified", newStatus: "Assigned", updatedBy: users[1]._id, remarks: "Demo assigned to field worker" }
]);
await Notification.create([
  { recipient: users[0]._id, complaint: complaint._id, type: "ComplaintSubmitted", message: "Demo complaint submitted" },
  { recipient: users[2]._id, complaint: complaint._id, type: "ComplaintAssigned", message: "Demo complaint assigned to you" }
]);

console.log("Seeded demo MCMS data.");
console.log("citizen@mcms.local / Demo@123");
console.log("officer@mcms.local / Demo@123");
console.log("worker@mcms.local / Demo@123");
console.log("admin@mcms.local / Demo@123");
await mongoose.disconnect();
