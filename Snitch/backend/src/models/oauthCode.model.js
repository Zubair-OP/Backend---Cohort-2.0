import mongoose from "mongoose";

// Short-lived, single-use authorization code issued when a seller clicks "Allow".
const oauthCodeSchema = new mongoose.Schema({
  codeHash: { type: String, required: true, unique: true },
  appId: { type: mongoose.Schema.Types.ObjectId, ref: "OAuthApp", required: true },
  sellerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  redirectUri: { type: String, required: true },
  used: { type: Boolean, default: false },
  expiresAt: { type: Date, required: true },
});

oauthCodeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model("OAuthCode", oauthCodeSchema);
