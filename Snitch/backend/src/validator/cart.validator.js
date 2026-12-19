import { body, param,validationResult } from "express-validator";

function validateRequest(req, res, next) {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    next();
}

export const MAX_QUANTITY = 20;

export const cartItemParamsValidator = [
    param("productId").isMongoId().withMessage("Invalid product ID"),
    param("variantId").optional().isMongoId().withMessage("Invalid variant ID"),
    validateRequest,
];

export const addToCartValidator = [
    param("productId").isMongoId().withMessage("Invalid product ID"),
    param("variantId").isMongoId().withMessage("Invalid variant ID"),
    body("quantity").optional().isInt({ min: 1, max: MAX_QUANTITY }).withMessage(`Quantity must be between 1 and ${MAX_QUANTITY}`).toInt(),
    validateRequest,
];

export const addToCartNoVariantValidator = [
    param("productId").isMongoId().withMessage("Invalid product ID"),
    body("quantity").optional().isInt({ min: 1, max: MAX_QUANTITY }).withMessage(`Quantity must be between 1 and ${MAX_QUANTITY}`).toInt(),
    validateRequest,
];