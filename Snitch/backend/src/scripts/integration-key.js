import connectDB from "../config/db.js";
import UserModel from "../models/user.model.js";
import IntegrationModel from "../models/integration.model.js";
import {
  generateIntegrationApiKey,
  hashIntegrationApiKey,
  integrationKeyLookup,
} from "../services/integrationKey.services.js";

const [, , command, ...args] = process.argv;
const emailArg = args.find((arg) => arg.startsWith("--owner-email="));
const ownerEmail = emailArg?.split("=")[1]?.trim().toLowerCase();

if (!["generate", "regenerate", "activate", "revoke"].includes(command) || !ownerEmail) {
  console.error(
    "Usage: npm run integration:key -- <generate|regenerate|activate|revoke> --owner-email=admin@example.com",
  );
  process.exitCode = 1;
} else {
  try {
    await connectDB();
    const owner = await UserModel.findOne({ email: ownerEmail, role: "seller" });
    if (!owner) throw new Error("A seller account with that email was not found");

    let integration = await IntegrationModel.findOne({ ownerId: owner._id, name: "CampaignForge" })
      .select("+keyHash +keySalt");

    if (command === "activate" || command === "revoke") {
      if (!integration) throw new Error("Integration is not configured");
      integration.active = command === "activate";
      await integration.save();
      console.log(`Integration ${integration.active ? "activated" : "revoked"}.`);
    } else {
      const apiKey = generateIntegrationApiKey();
      const { hash, salt } = await hashIntegrationApiKey(apiKey);
      if (!integration) {
        integration = new IntegrationModel({
          name: "CampaignForge",
          ownerId: owner._id,
        });
      }
      integration.keyHash = hash;
      integration.keySalt = salt;
      integration.keyLookup = integrationKeyLookup(apiKey);
      integration.active = true;
      await integration.save();
      console.log("Store this API key securely. It will not be shown again:");
      console.log(apiKey);
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    const mongoose = await import("mongoose");
    await mongoose.default.disconnect();
  }
}
