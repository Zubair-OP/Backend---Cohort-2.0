import mongoose from "mongoose";

const integrationRequestSchema = new mongoose.Schema(
  {
    integrationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Integration",
      required: true,
    },
    idempotencyKey: {
      type: String,
      required: true,
    },
    requestHash: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ["processing", "completed"],
      required: true,
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
    },
  },
  { timestamps: true },
);

integrationRequestSchema.index(
  { integrationId: 1, idempotencyKey: 1 },
  { unique: true },
);

export default mongoose.model("IntegrationRequest", integrationRequestSchema);
