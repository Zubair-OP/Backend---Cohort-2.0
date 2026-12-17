import { Router } from "express";
import multer from "multer";
import {
  createIntegrationProduct,
  deleteIntegrationProduct,
  disconnectIntegration,
  getIntegrationProduct,
  getIntegrationStatus,
  integrationHealth,
  listIntegrationProducts,
  setIntegrationActive,
  updateIntegrationProduct,
} from "../controllers/integration.controller.js";
import { authenticateIntegration } from "../middleware/integrationAuth.middleware.js";
import { authenticateIntegrationAdmin } from "../middleware/integrationAdmin.middleware.js";
import { integrationLimiter } from "../middleware/rateLimit.js";

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 7 * 1024 * 1024, files: 7, fieldSize: 100 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (!["image/jpeg", "image/png", "image/gif", "image/webp"].includes(file.mimetype)) {
      return callback(new Error("Only JPG, PNG, GIF, or WEBP images are allowed"), false);
    }
    callback(null, true);
  },
});
const uploadImages = (req, res, next) => {
  upload.array("images", 7)(req, res, (error) => {
    if (!error) return next();
    return res.status(400).json({
      success: false,
      message: "Invalid image upload",
      errors: [{ path: "images", msg: error.message }],
    });
  });
};

router.use(integrationLimiter, authenticateIntegration);
router.get("/health", integrationHealth);
router.delete("/connection", disconnectIntegration);
router.post("/products", uploadImages, createIntegrationProduct);
router.patch("/products/:id", uploadImages, updateIntegrationProduct);
router.get("/products/:id", getIntegrationProduct);
router.delete("/products/:id", deleteIntegrationProduct);
router.get("/products", listIntegrationProducts);

const adminRouter = Router();
adminRouter.use(authenticateIntegrationAdmin);
adminRouter.get("/key/status", getIntegrationStatus);
adminRouter.post("/key/activate", setIntegrationActive);
adminRouter.post("/key/revoke", setIntegrationActive);

export { adminRouter as integrationAdminRoutes };
export default router;
