import crypto from "crypto";
import mongoose from "mongoose";
import ProductModel from "../models/product.model.js";
import IntegrationRequestModel from "../models/integrationRequest.model.js";
import IntegrationModel from "../models/integration.model.js";
import { uploadImage, deleteImage } from "../services/storage.services.js";
import { config } from "../config/config.js";

const CATEGORIES = ["shirts", "pants", "caps", "hoodies", "shoes", "Kameez Shalwar"];
const STATUSES = ["draft", "published", "archived"];
const MAX_IMAGES = 7;
const MAX_PAGE_SIZE = 100;

function response(res, status, message, data = undefined, errors = []) {
  const body = { success: status < 400, message, errors };
  if (data !== undefined) body.data = data;
  return res.status(status).json(body);
}

function parseNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export function validateImage(file) {
  const allowedTypes = new Map([
    ["image/jpeg", [0xff, 0xd8, 0xff]],
    ["image/png", [0x89, 0x50, 0x4e, 0x47]],
    ["image/gif", [0x47, 0x49, 0x46, 0x38]],
    ["image/webp", [0x52, 0x49, 0x46, 0x46]],
  ]);
  const signature = allowedTypes.get(file.mimetype);
  const extension = file.originalname.toLowerCase().split(".").pop();
  const expectedExtensions = {
    "image/jpeg": ["jpg", "jpeg"],
    "image/png": ["png"],
    "image/gif": ["gif"],
    "image/webp": ["webp"],
  };

  if (!signature || !expectedExtensions[file.mimetype]?.includes(extension)) {
    return "Only valid JPG, PNG, GIF, or WEBP images are allowed";
  }

  if (!signature.every((byte, index) => file.buffer[index] === byte)) {
    return "Image content does not match its declared format";
  }

  if (file.mimetype === "image/webp" && file.buffer.subarray(8, 12).toString() !== "WEBP") {
    return "Image content does not match its declared format";
  }

  return null;
}

export function validateProductInput(body, { partial = false } = {}) {
  const errors = [];
  const required = (field, message) => {
    if (!partial && (body[field] === undefined || String(body[field]).trim() === "")) {
      errors.push({ path: field, msg: message });
    }
  };

  required("title", "Product title is required");
  required("description", "Product description is required");
  required("category", "Product category is required");

  if (body.title !== undefined && (String(body.title).trim().length < 3 || String(body.title).length > 200)) {
    errors.push({ path: "title", msg: "Product title must be between 3 and 200 characters" });
  }
  if (body.description !== undefined && (String(body.description).trim().length < 10 || String(body.description).length > 10000)) {
    errors.push({ path: "description", msg: "Product description must be between 10 and 10000 characters" });
  }
  if (body.category !== undefined && !CATEGORIES.includes(body.category)) {
    errors.push({ path: "category", msg: "Invalid product category" });
  }

  const price = body.priceAmount ?? body.price?.amount;
  if (!partial || price !== undefined) {
    const amount = parseNumber(price);
    if (amount === null || amount <= 0) {
      errors.push({ path: "price", msg: "Price amount must be greater than zero" });
    }
  }

  const currency = body.priceCurrency ?? body.price?.currency;
  if (!partial || currency !== undefined) {
    if (!/^[A-Za-z]{3}$/.test(String(currency || ""))) {
      errors.push({ path: "currency", msg: "Currency must be a 3-letter code" });
    }
  }

  if (partial && body.price !== undefined && (typeof body.price !== "object" || body.price === null)) {
    errors.push({ path: "price", msg: "Price must be an object with amount and currency" });
  }

  if (body.status !== undefined && !STATUSES.includes(body.status)) {
    errors.push({ path: "status", msg: "Status must be draft, published, or archived" });
  }
  if (body.stock !== undefined && (!Number.isInteger(Number(body.stock)) || Number(body.stock) < 0)) {
    errors.push({ path: "stock", msg: "Stock must be a non-negative integer" });
  }
  if (body.sku !== undefined && String(body.sku).trim().length > 100) {
    errors.push({ path: "sku", msg: "SKU must be 100 characters or fewer" });
  }

  return errors;
}

function productData(product) {
  return {
    id: product._id,
    title: product.title,
    description: product.description,
    price: product.price,
    category: product.category,
    sku: product.sku,
    stock: product.stock,
    status: product.status,
    seoTitle: product.seoTitle,
    seoDescription: product.seoDescription,
    images: product.images,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
  };
}

function requestHash(req) {
  const body = JSON.stringify(req.body || {});
  const files = (req.files || []).map((file) => crypto.createHash("sha256").update(file.buffer).digest("hex"));
  return crypto.createHash("sha256").update(`${body}:${files.join(",")}`).digest("hex");
}

async function uploadProductImages(files) {
  for (const file of files) {
    const validationError = validateImage(file);
    if (validationError) {
      const error = new Error(validationError);
      error.statusCode = 400;
      throw error;
    }
  }

  const uploaded = await Promise.all(files.map((file) => uploadImage(file, "snitch/products")));
  return uploaded.map((image) => ({ url: image.url, fileId: image.fileId }));
}

/** The connected app disconnects itself: its key is deleted and stops working. */
export async function disconnectIntegration(req, res) {
  await IntegrationModel.deleteOne({ _id: req.integration._id });
  return response(res, 200, "Disconnected", { id: req.integration._id });
}

export async function integrationHealth(req, res) {
  return response(res, 200, "Connection successful", {
    storeName: config.STORE_NAME,
    connectionStatus: "connected",
    apiVersion: config.INTEGRATION_API_VERSION,
  });
}

export async function createIntegrationProduct(req, res) {
  const files = req.files || [];
  if (files.length === 0 || files.length > MAX_IMAGES) {
    return response(res, 400, "Validation failed", undefined, [
      { path: "images", msg: `Provide between 1 and ${MAX_IMAGES} images` },
    ]);
  }

  const errors = validateProductInput(req.body);
  if (errors.length) return response(res, 400, "Validation failed", undefined, errors);

  const idempotencyKey = req.get("Idempotency-Key");
  if (!idempotencyKey || idempotencyKey.length > 128) {
    return response(res, 400, "A valid Idempotency-Key header is required", undefined, []);
  }

  const hash = requestHash(req);
  let requestRecord;
  try {
    requestRecord = await IntegrationRequestModel.create({
      integrationId: req.integration._id,
      idempotencyKey,
      requestHash: hash,
      status: "processing",
    });
  } catch (error) {
    if (error?.code !== 11000) throw error;
    requestRecord = await IntegrationRequestModel.findOne({
      integrationId: req.integration._id,
      idempotencyKey,
    });
    if (!requestRecord || requestRecord.requestHash !== hash) {
      return response(res, 409, "Idempotency key was already used for a different request", undefined, []);
    }
    if (requestRecord.status === "completed") {
      const existing = await ProductModel.findById(requestRecord.productId).lean();
      return response(res, 200, "Product already created", productData(existing));
    }
    return response(res, 409, "This request is already being processed", undefined, []);
  }

  try {
    const images = await uploadProductImages(files);
    const priceAmount = parseNumber(req.body.priceAmount ?? req.body.price?.amount);
    const currency = String(req.body.priceCurrency ?? req.body.price?.currency).toUpperCase();
    const product = await ProductModel.create({
      title: String(req.body.title).trim(),
      description: String(req.body.description).trim(),
      price: { amount: priceAmount, currency },
      category: req.body.category,
      status: req.body.status || "draft",
      sku: req.body.sku?.trim() || undefined,
      stock: req.body.stock === undefined ? undefined : Number(req.body.stock),
      seoTitle: req.body.seoTitle?.trim() || undefined,
      seoDescription: req.body.seoDescription?.trim() || undefined,
      sellerId: req.integration.ownerId,
      images,
    });

    await IntegrationRequestModel.updateOne(
      { _id: requestRecord._id },
      { $set: { status: "completed", productId: product._id } },
    );
    return response(res, 201, "Product created successfully", productData(product));
  } catch (error) {
    await IntegrationRequestModel.deleteOne({ _id: requestRecord._id });
    if (error?.code === 11000) {
      return response(res, 409, "A product with this SKU already exists", undefined, []);
    }
    if (error.statusCode) return response(res, error.statusCode, error.message, undefined, []);
    console.error("Integration product creation failed:", error.message);
    return response(res, 500, "Product could not be created", undefined, []);
  }
}

export async function updateIntegrationProduct(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return response(res, 400, "Invalid product id", undefined, []);
  }

  const errors = validateProductInput(req.body, { partial: true });
  if (errors.length) return response(res, 400, "Validation failed", undefined, errors);

  try {
    const product = await ProductModel.findOne({
      _id: req.params.id,
      sellerId: req.integration.ownerId,
    });
    if (!product) return response(res, 404, "Product not found", undefined, []);

    const fields = ["title", "description", "category", "status", "sku", "seoTitle", "seoDescription"];
    for (const field of fields) {
      if (req.body[field] !== undefined) product[field] = req.body[field];
    }
    if (req.body.stock !== undefined) product.stock = Number(req.body.stock);
    if (req.body.priceAmount !== undefined || req.body.priceCurrency !== undefined || req.body.price !== undefined) {
      product.price = {
        amount: parseNumber(req.body.priceAmount ?? req.body.price?.amount ?? product.price.amount),
        currency: String(req.body.priceCurrency ?? req.body.price?.currency ?? product.price.currency).toUpperCase(),
      };
    }
    let removedImages = [];
    if (req.files?.length) {
      const uploaded = await uploadProductImages(req.files);
      if (req.body.replaceImages === "true") {
        removedImages = product.images.map((image) => image.fileId).filter(Boolean);
        product.images = uploaded;
      } else {
        product.images.push(...uploaded);
      }
    }

    await product.save();
    await Promise.all(removedImages.map(deleteImage));
    return response(res, 200, "Product updated successfully", productData(product));
  } catch (error) {
    if (error?.code === 11000) return response(res, 409, "A product with this SKU already exists", undefined, []);
    if (error.statusCode) return response(res, error.statusCode, error.message, undefined, []);
    console.error("Integration product update failed:", error.message);
    return response(res, 500, "Product could not be updated", undefined, []);
  }
}

export async function deleteIntegrationProduct(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return response(res, 400, "Invalid product id", undefined, []);
  const product = await ProductModel.findOneAndDelete({
    _id: req.params.id,
    sellerId: req.integration.ownerId,
  });
  if (!product) return response(res, 404, "Product not found", undefined, []);
  await Promise.all(product.images.map((image) => deleteImage(image.fileId)));
  return response(res, 200, "Product deleted successfully", { id: product._id });
}

export async function getIntegrationProduct(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return response(res, 400, "Invalid product id", undefined, []);
  const product = await ProductModel.findOne({
    _id: req.params.id,
    sellerId: req.integration.ownerId,
  }).lean();
  if (!product) return response(res, 404, "Product not found", undefined, []);
  return response(res, 200, "Product fetched successfully", productData(product));
}

export async function listIntegrationProducts(req, res) {
  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 20, 1), MAX_PAGE_SIZE);
  const search = typeof req.query.search === "string" ? req.query.search.trim().slice(0, 100) : "";
  const query = { sellerId: req.integration.ownerId };

  if (req.query.status && STATUSES.includes(req.query.status)) query.status = req.query.status;
  if (search) {
    const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    query.$or = [
      { title: { $regex: safeSearch, $options: "i" } },
      { sku: { $regex: safeSearch, $options: "i" } },
    ];
  }

  const [products, total] = await Promise.all([
    ProductModel.find(query).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    ProductModel.countDocuments(query),
  ]);
  return response(res, 200, "Products fetched successfully", {
    products: products.map(productData),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

export async function getIntegrationStatus(req, res) {
  const integration = await IntegrationModel.findOne({ ownerId: req.user._id }).select("name active lastUsedAt");
  if (!integration) return response(res, 404, "Integration is not configured", undefined, []);
  return response(res, 200, "Integration status fetched", {
    name: integration.name,
    active: integration.active,
    lastUsedAt: integration.lastUsedAt,
  });
}

export async function setIntegrationActive(req, res) {
  const active = req.path.endsWith("/activate");
  const integration = await IntegrationModel.findOneAndUpdate(
    { ownerId: req.user._id },
    { $set: { active } },
    { new: true, projection: { name: 1, active: 1 } },
  );
  if (!integration) return response(res, 404, "Integration is not configured", undefined, []);
  return response(res, 200, `Integration ${active ? "activated" : "revoked"}`, {
    name: integration.name,
    active: integration.active,
  });
}
