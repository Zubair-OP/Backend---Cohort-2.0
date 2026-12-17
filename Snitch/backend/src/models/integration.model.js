import mongoose from "mongoose";

const integrationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    keyHash: {
      type: String,
      required: true,
      select: false,
    },
    keySalt: {
      type: String,
      required: true,
      select: false,
    },
    // sha256 of the key, so a request finds its integration with one indexed lookup.
    keyLookup: {
      type: String,
      select: false,
    },
    // Set when the key was issued through "Connect" (OAuth) for a registered app.
    appId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "OAuthApp",
    },
    active: {
      type: Boolean,
      default: true,
    },
    lastUsedAt: Date,
  },
  { timestamps: true },
);

integrationSchema.index({ ownerId: 1, name: 1 }, { unique: true });
integrationSchema.index({ keyLookup: 1 }, { unique: true, sparse: true });

export default mongoose.model("Integration", integrationSchema);
