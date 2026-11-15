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
    active: {
      type: Boolean,
      default: true,
    },
    lastUsedAt: Date,
  },
  { timestamps: true },
);

integrationSchema.index({ ownerId: 1, name: 1 }, { unique: true });

export default mongoose.model("Integration", integrationSchema);
