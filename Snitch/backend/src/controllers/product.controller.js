import ProductModel from "../models/product.model.js";
import { uploadImage } from "../services/storage.services.js";
import mongoose from "mongoose";

const PRODUCT_CATEGORIES = ["shirts", "pants", "caps", "hoodies", "shoes", "Kameez Shalwar"];
const MAX_SEARCH_LENGTH = 100;

/** Parses the stock/price fields of a variant form. Returns { error } when a value is invalid. */
function parseVariantFields(body) {
  const fields = {};
  if (body.stock !== undefined && body.stock !== "") {
    const stock = Number(body.stock);
    if (!Number.isInteger(stock) || stock < 0 || stock > 100000) return { error: "Stock must be a whole number of 0 or more" };
    fields.stock = stock;
  }
  if (body.priceAmount !== undefined && body.priceAmount !== "") {
    const amount = Number(body.priceAmount);
    if (!Number.isFinite(amount) || amount <= 0) return { error: "Price must be greater than zero" };
    fields.priceAmount = amount;
  }
  if (body.attributes !== undefined) {
    let attributes;
    try {
      attributes = typeof body.attributes === "string" ? JSON.parse(body.attributes || "{}") : body.attributes;
    } catch {
      return { error: "Invalid attributes JSON" };
    }
    if (!attributes || typeof attributes !== "object" || Array.isArray(attributes)) return { error: "Invalid attributes" };
    const entries = Object.entries(attributes)
      .map(([key, value]) => [String(key).trim().slice(0, 40), String(value ?? "").trim().slice(0, 60)])
      .filter(([key, value]) => key && value);
    if (entries.length > 10) return { error: "A variant can have at most 10 attributes" };
    fields.attributes = Object.fromEntries(entries);
  }
  return { fields };
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const addProduct = async (req, res) => {
  try {
    const { title, description, priceAmount, priceCurrency, category } = req.body;
    const sellerId = req.user._id;
    const files = req.files || [];

    if (!files.length) {
      return res.status(400).json({ message: "At least one image is required" });
    }

    const images = await Promise.all(
      files.map(async (image) => {
        const uploadedImage = await uploadImage(image);
        return {
          url: uploadedImage.url,
          fileId: uploadedImage.fileId,
        };
      }),
    );

    const product = await ProductModel.create({
      title,
      description,
      price: {
        amount: Number(priceAmount),
        currency: priceCurrency || "PKR",
      },
      category,
      sellerId,
      images,
    });

    res.status(201).json({
      message: "Product added successfully",
      success: true,
      product,
    });
  } catch (error) {
    console.error("addProduct failed:", error.message);
    res.status(500).json({ message: "Failed to add product" });
  }
};

export const getAllProducts = async (req, res) => {
  try {
    const seller = req.user;
    const products = await ProductModel.find({ sellerId: seller._id })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    res.status(200).json({
      message: "All products are fetched",
      success: true,
      products,
    });
  } catch (error) {
    console.error("getAllProducts failed:", error.message);
    res.status(500).json({ message: "Failed to fetch products" });
  }
};

export const getAllProductslist = async (req, res) => {
  try {
    const products = await ProductModel.find({
      $or: [{ status: "published" }, { status: { $exists: false } }],
    })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    res.status(200).json({
      message: "All products are fetched",
      success: true,
      products,
    });
  } catch (error) {
    console.error("getAllProductslist failed:", error.message);
    res.status(500).json({ message: "Failed to fetch products" });
  }
};

export const filterProducts = async (req, res) => {
  try {
    const category = typeof req.query.category === "string" ? req.query.category : "all";
    const search = typeof req.query.search === "string" ? req.query.search : "";
    const sortBy = typeof req.query.sortBy === "string" ? req.query.sortBy : "latest";
    const normalizedSearch = search.trim().slice(0, MAX_SEARCH_LENGTH);
    const query = {
      $and: [{ $or: [{ status: "published" }, { status: { $exists: false } }] }],
    };

    if (category !== "all" && !PRODUCT_CATEGORIES.includes(category)) {
      return res.status(400).json({ message: "Invalid product category" });
    }

    if (category !== "all") {
      query.category = category;
    }

    if (normalizedSearch) {
      const safeSearch = escapeRegex(normalizedSearch);
      query.$or = [
        { title: { $regex: safeSearch, $options: "i" } },
        { description: { $regex: safeSearch, $options: "i" } },
      ];
    }

    const sortOptions = {
      latest: { createdAt: -1 },
      "price-low": { "price.amount": 1, createdAt: -1 },
      "price-high": { "price.amount": -1, createdAt: -1 },
    };

    const products = await ProductModel.find(query)
      .sort(sortOptions[sortBy] || sortOptions.latest)
      .limit(100)
      .lean();

    res.status(200).json({
      message: "Filtered products fetched successfully",
      success: true,
      count: products.length,
      appliedFilters: {
        category,
        search: normalizedSearch,
        sortBy,
      },
      products,
    });
  } catch (error) {
    console.error("filterProducts failed:", error.message);
    res.status(500).json({ message: "Failed to filter products" });
  }
};

export const getProductById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid product id" });
    }

    const product = await ProductModel.findOne({
      _id: id,
      $or: [{ status: "published" }, { status: { $exists: false } }],
    }).lean();

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.status(200).json({
      message: "Product fetched successfully",
      success: true,
      product,
    });
  } catch (error) {
    console.error("getProductById failed:", error.message);
    res.status(500).json({ message: "Failed to fetch product" });
  }
};

export async function addProductVariant(req, res) {
  try {
    const productId = req.params.productId;

    const product = await ProductModel.findOne({
      _id: productId,
      sellerId: req.user._id,
    });

    if (!product) {
      return res.status(404).json({ message: "Product not found", success: false });
    }

    const { fields, error } = parseVariantFields(req.body);
    if (error) {
      return res.status(400).json({ message: error, success: false });
    }

    const files = req.files || [];
    const images = [];

    if (files.length > 0) {
      const uploaded = await Promise.all(
        files.map((file) => uploadImage(file))
      );
      uploaded.forEach((img) => images.push({ url: img.url }));
    }

    product.variants.push({
      images,
      price: {
        amount: fields.priceAmount ?? product.price.amount,
        currency: product.price.currency,
      },
      stock: fields.stock ?? 0,
      attributes: fields.attributes || {},
    });

    await product.save();

    return res.status(200).json({
      message: "Product variant added successfully",
      success: true,
      product,
    });
  } catch (error) {
    console.error("addProductVariant failed:", error.message);
    res.status(500).json({ message: "Failed to add variant" });
  }
}

export async function updateProductVariant(req, res) {
  try {
    const { productId, variantId } = req.params;

    const product = await ProductModel.findOne({ _id: productId, sellerId: req.user._id });
    if (!product) {
      return res.status(404).json({ message: "Product not found", success: false });
    }

    const variant = product.variants.id(variantId);
    if (!variant) {
      return res.status(404).json({ message: "Variant not found", success: false });
    }

    const { fields, error } = parseVariantFields(req.body);
    if (error) {
      return res.status(400).json({ message: error, success: false });
    }

    if (fields.stock !== undefined) variant.stock = fields.stock;
    if (fields.priceAmount !== undefined) {
      variant.price = {
        amount: fields.priceAmount,
        currency: variant.price?.currency || product.price.currency,
      };
    }
    if (fields.attributes) variant.attributes = fields.attributes;

    await product.save();

    return res.status(200).json({ message: "Variant updated successfully", success: true, product });
  } catch (error) {
    console.error("updateProductVariant failed:", error.message);
    res.status(500).json({ message: "Failed to update variant" });
  }
}

export async function deleteProductVariant(req, res) {
  try {
    const { productId, variantId } = req.params;

    const product = await ProductModel.findOne({ _id: productId, sellerId: req.user._id });
    if (!product) {
      return res.status(404).json({ message: "Product not found", success: false });
    }

    product.variants.pull({ _id: variantId });
    await product.save();

    return res.status(200).json({ message: "Variant deleted successfully", success: true, product });
  } catch (error) {
    console.error("deleteProductVariant failed:", error.message);
    res.status(500).json({ message: "Failed to delete variant" });
  }
}
