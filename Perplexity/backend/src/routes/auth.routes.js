import { Router } from "express";
const router = Router();
import { register, login, getme, logout } from "../controller/auth.controller.js";
import {
  registerValidator,
  loginValidator,
  handleValidationErrors,
} from "../validators/auth.validator.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

router.post("/register", registerValidator, handleValidationErrors, register);
router.post("/login", loginValidator, handleValidationErrors, login);
router.get("/get-me", authMiddleware, getme);
// No auth required: an expired session must still be able to clear its cookie
router.post("/logout", logout);

export default router;
