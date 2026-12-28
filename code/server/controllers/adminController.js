import bcrypt from "bcryptjs";
import User from "../models/User.js";
import Department from "../models/Department.js";
import Complaint from "../models/Complaint.js";

export async function listUsers(_req, res) {
  res.json({ success: true, data: await User.find().populate("department", "name").sort({ createdAt: -1 }) });
}

export async function createUser(req, res) {
  const { name, email, password, role, phone, department } = req.body;
  if (!name || !email || !password || password.length < 8) return res.status(400).json({ success: false, message: "Name, email and an 8-character password are required" });
  if (!["Municipal Officer", "Field Worker", "Administrator", "Citizen"].includes(role)) return res.status(400).json({ success: false, message: "Invalid role" });
  if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ success: false, message: "Email is already registered" });
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, passwordHash, role, phone, department: department || null });
  res.status(201).json({ success: true, data: user });
}

export async function updateUser(req, res) {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ success: false, message: "User not found" });
  if (req.body.role && ["Citizen", "Municipal Officer", "Field Worker", "Administrator"].includes(req.body.role)) user.role = req.body.role;
  if (typeof req.body.active === "boolean") user.active = req.body.active;
  if (req.body.department !== undefined) user.department = req.body.department || null;
  if (req.body.name) user.name = req.body.name;
  await user.save();
  res.json({ success: true, data: user });
}

export async function listDepartments(_req, res) {
  res.json({ success: true, data: await Department.find().sort({ name: 1 }) });
}

export async function saveDepartment(req, res) {
  const { name, description, active } = req.body;
  if (!name?.trim()) return res.status(400).json({ success: false, message: "Department name is required" });
  if (req.params.id) {
    const department = await Department.findByIdAndUpdate(req.params.id, { name, description, active }, { new: true, runValidators: true });
    if (!department) return res.status(404).json({ success: false, message: "Department not found" });
    return res.json({ success: true, data: department });
  }
  const department = await Department.create({ name, description, active: active ?? true });
  res.status(201).json({ success: true, data: department });
}

export async function complaintOverview(_req, res) {
  const [total, byStatus, byCategory] = await Promise.all([
    Complaint.countDocuments(),
    Complaint.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Complaint.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }])
  ]);
  res.json({ success: true, data: { total, byStatus, byCategory } });
}
