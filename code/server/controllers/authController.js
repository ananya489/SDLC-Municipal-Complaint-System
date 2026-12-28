import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

function sign(user) {
  return jwt.sign({ userId: user._id.toString(), role: user.role }, process.env.JWT_SECRET || "development-only-secret", { expiresIn: process.env.JWT_EXPIRES_IN || "7d" });
}

export async function register(req, res) {
  const { name, email, phone, address, password } = req.body;
  if (!name || !email || !password || password.length < 8) return res.status(400).json({ success: false, message: "Name, email and an 8-character password are required" });
  if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ success: false, message: "Email is already registered" });
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, phone, address, passwordHash, role: "Citizen" });
  res.status(201).json({ success: true, data: { token: sign(user), user: { id: user._id, name: user.name, email: user.email, role: user.role } } });
}

export async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ success: false, message: "Email and password are required" });
  const user = await User.findOne({ email: email.toLowerCase() }).select("+passwordHash");
  if (!user || !user.active || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ success: false, message: "Invalid email or password" });
  }
  res.json({ success: true, data: { token: sign(user), user: { id: user._id, name: user.name, email: user.email, role: user.role, department: user.department } } });
}

export async function profile(req, res) {
  if (req.method === "PATCH") {
    const { name, phone, address } = req.body;
    Object.assign(req.user, { name: name ?? req.user.name, phone: phone ?? req.user.phone, address: address ?? req.user.address });
    await req.user.save();
  }
  res.json({ success: true, data: { id: req.user._id, name: req.user.name, email: req.user.email, phone: req.user.phone, address: req.user.address, role: req.user.role, department: req.user.department, active: req.user.active } });
}
