import IntegrationModel from "../models/integration.model.js";
import { integrationKeyLookup, verifyIntegrationApiKey } from "../services/integrationKey.services.js";
import { config } from "../config/config.js";

function unauthorized(res) {
  return res.status(401).json({
    success: false,
    message: "Invalid integration credentials",
    errors: [],
  });
}

export async function authenticateIntegration(req, res, next) {
  if (config.NODE_ENV === "production" && req.secure !== true) {
    return res.status(400).json({
      success: false,
      message: "HTTPS is required",
      errors: [],
    });
  }

  const authorization = req.get("authorization") || "";
  const [scheme, apiKey, ...extra] = authorization.split(" ");

  if (scheme !== "Bearer" || !apiKey || extra.length > 0) {
    return unauthorized(res);
  }

  try {
    // Keys issued since keyLookup existed are found by one indexed lookup; older keys by a scan.
    const byLookup = await IntegrationModel.findOne({ keyLookup: integrationKeyLookup(apiKey), active: true })
      .select("+keyHash +keySalt");
    const integrations = byLookup
      ? [byLookup]
      : await IntegrationModel.find({ active: true, keyLookup: { $exists: false } })
          .select("+keyHash +keySalt")
          .limit(25);

    for (const integration of integrations) {
      if (await verifyIntegrationApiKey(apiKey, integration.keyHash, integration.keySalt)) {
        req.integration = integration;
        await IntegrationModel.updateOne(
          { _id: integration._id },
          { $set: { lastUsedAt: new Date() } },
        );
        return next();
      }
    }

    return unauthorized(res);
  } catch (error) {
    console.error("Integration authentication failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Integration authentication failed",
      errors: [],
    });
  }
}
