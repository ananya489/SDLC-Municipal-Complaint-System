import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { checkUserAuthorization } from "../utils/authorization.js";

export function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return res.status(401).json({ success: false, message: "Authentication required" });
  try {
    const payload = jwt.verify(header.slice(7), process.env.JWT_SECRET || "development-only-secret");
    req.auth = payload;
    next();
  } catch {
    res.status(401).json({ success: false, message: "Invalid or expired token" });
  }
}

export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.auth || !checkUserAuthorization(req.auth.role, roles)) {
      return res.status(403).json({ success: false, message: "Insufficient permissions" });
    }
    next();
  };
}

export async function requireActiveUser(req, res, next) {
  const user = await User.findById(req.auth.userId);
  if (!user || !user.active) return res.status(403).json({ success: false, message: "Account is inactive" });
  req.user = user;
  next();
}
