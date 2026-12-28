import { Router } from "express";
import { register, login, profile } from "../controllers/authController.js";
import { authenticate, requireActiveUser } from "../middleware/auth.js";

const router = Router();
router.post("/register", register);
router.post("/login", login);
router.get("/profile", authenticate, requireActiveUser, profile);
router.patch("/profile", authenticate, requireActiveUser, profile);
export default router;
