import { config } from "../config/config.js";
import { authenticateSeller } from "./auth.middlleware.js";

export const authenticateIntegrationAdmin = [
  authenticateSeller,
  (req, res, next) => {
    if (!config.INTEGRATION_ADMIN_EMAIL) {
      return res.status(503).json({
        success: false,
        message: "Integration management is not configured",
        errors: [],
      });
    }

    if (req.user.email.toLowerCase() !== config.INTEGRATION_ADMIN_EMAIL.toLowerCase()) {
      return res.status(403).json({
        success: false,
        message: "Forbidden",
        errors: [],
      });
    }

    next();
  },
];
