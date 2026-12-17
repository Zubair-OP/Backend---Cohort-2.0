import { Router } from "express";
import rateLimit from "express-rate-limit";
import { authenticateSeller } from "../middleware/auth.middlleware.js";
import {
  authorize,
  getAuthorizeInfo,
  listConnections,
  revokeConnection,
  token,
} from "../controllers/oauth.controller.js";

const oauthLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "rate_limited", error_description: "Too many requests, please try again later." },
});

const router = Router();
router.use(oauthLimiter);
router.get("/authorize", getAuthorizeInfo);
router.post("/authorize", authenticateSeller, authorize);
router.post("/token", token);
router.get("/connections", authenticateSeller, listConnections);
router.delete("/connections/:id", authenticateSeller, revokeConnection);

export default router;
