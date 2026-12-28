import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, trim: true, maxlength: 20 },
  address: { type: String, trim: true, maxlength: 300 },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ["Citizen", "Municipal Officer", "Field Worker", "Administrator"], required: true },
  department: { type: mongoose.Schema.Types.ObjectId, ref: "Department", default: null },
  active: { type: Boolean, default: true }
}, { timestamps: true });

export default mongoose.model("User", userSchema);
