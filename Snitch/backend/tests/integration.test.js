import crypto from "crypto";
import { describe, expect, it, vi } from "vitest";
import {
  generateIntegrationApiKey,
  hashIntegrationApiKey,
  verifyIntegrationApiKey,
} from "../src/services/integrationKey.services.js";
import { validateImage, validateProductInput } from "../src/controllers/integration.controller.js";

describe("Integration API key security", () => {
  it("generates a high-entropy key and verifies only the original value", async () => {
    const key = generateIntegrationApiKey();
    const { hash, salt } = await hashIntegrationApiKey(key);

    expect(key).toMatch(/^snitch_[A-Za-z0-9_-]{43}$/);
    expect(await verifyIntegrationApiKey(key, hash, salt)).toBe(true);
    expect(await verifyIntegrationApiKey(`${key}x`, hash, salt)).toBe(false);
    expect(hash).not.toContain(key);
  });
});

describe("Integration product validation", () => {
  it("requires valid product fields and rejects invalid publishing data", () => {
    const errors = validateProductInput({
      title: "x",
      description: "short",
      priceAmount: "-1",
      priceCurrency: "PK",
      category: "invalid",
      status: "live",
    });

    expect(errors.map((error) => error.path)).toEqual(
      expect.arrayContaining(["title", "description", "price", "currency", "category", "status"]),
    );
  });

  it("accepts a valid partial update", () => {
    expect(validateProductInput({ status: "published", stock: 4 }, { partial: true })).toEqual([]);
  });

  it("rejects malformed partial price data", () => {
    const errors = validateProductInput({ price: "invalid" }, { partial: true });

    expect(errors).toEqual([
      { path: "price", msg: "Price must be an object with amount and currency" },
    ]);
  });
});

describe("Integration image validation", () => {
  it("checks MIME type, extension, and file signature", () => {
    const png = {
      mimetype: "image/png",
      originalname: "product.png",
      buffer: Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), crypto.randomBytes(16)]),
    };
    const spoofed = { ...png, mimetype: "image/jpeg", originalname: "product.jpg" };

    expect(validateImage(png)).toBeNull();
    expect(validateImage(spoofed)).toContain("format");
  });
});

describe("Integration authentication boundary", () => {
  it("does not query the database when the API key is missing", async () => {
    vi.resetModules();
    const find = vi.fn();
    vi.doMock("../src/models/integration.model.js", () => ({ default: { find } }));
    const { authenticateIntegration } = await import("../src/middleware/integrationAuth.middleware.js");
    const req = { get: () => undefined };
    const json = vi.fn();
    const res = { status: vi.fn().mockReturnThis(), json };

    await authenticateIntegration(req, res, vi.fn());

    expect(res.status).toHaveBeenCalledWith(401);
    expect(find).not.toHaveBeenCalled();
    vi.doUnmock("../src/models/integration.model.js");
  });
});
