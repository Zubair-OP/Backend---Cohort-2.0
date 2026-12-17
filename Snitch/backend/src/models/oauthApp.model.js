import mongoose from "mongoose";

// A third-party app (e.g. Vocal Studios) that sellers can connect to their store.
const oauthAppSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, unique: true },
    website: { type: String, trim: true },
    clientId: { type: String, required: true, unique: true, index: true },
    clientSecretHash: { type: String, required: true, select: false },
    clientSecretSalt: { type: String, required: true, select: false },
    redirectUris: { type: [String], required: true, validate: (v) => v.length > 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export default mongoose.model("OAuthApp", oauthAppSchema);
