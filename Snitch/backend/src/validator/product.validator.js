import { body, param, validationResult } from "express-validator";

function validateRequest(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
}

export const productValidator = [
  body("title")
    .notEmpty()
    .withMessage("Product name is required")
    .isLength({ min: 3 })
    .withMessage("Product name must be at least 3 characters long"),
  body("description")
    .notEmpty()
    .withMessage("Product description is required")
    .isLength({ min: 10 })
    .withMessage("Product description must be at least 10 characters long"),
  body("priceAmount").isNumeric().withMessage("Price amount must be a number"),
  body("priceAmount").custom((value) => {
    if (!Number.isFinite(Number(value)) || Number(value) <= 0) {
      throw new Error("Price amount must be greater than zero");
    }
    return true;
  }),
  body("priceCurrency")
    .trim()
    .isLength({ min: 3, max: 3 })
    .withMessage("Price currency must be a 3-letter code"),
  body("category")
    .isIn(["shirts", "pants", "caps", "hoodies", "shoes", "Kameez Shalwar"])
    .withMessage("Invalid product category"),

  validateRequest,
];

export const variantParamsValidator = [
  param("productId").isMongoId().withMessage("Invalid product id"),
  param("variantId").optional().isMongoId().withMessage("Invalid variant id"),
  validateRequest,
];
