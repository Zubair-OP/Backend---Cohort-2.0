import { body, validationResult } from "express-validator";

function validateRequest(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  next();
}

export const registerValidator = [
  body("fullname")
    .isString()
    .trim()
    .notEmpty()
    .withMessage("Full name is required")
    .isLength({ min: 3, max: 80 })
    .withMessage("Full name must be between 3 and 80 characters long"),
  body("email")
    .trim()
    .isEmail()
    .withMessage("Valid email is required")
    .normalizeEmail(),
  body("password")
    .isString()
    .isLength({ min: 6, max: 128 })
    .withMessage("Password must be between 6 and 128 characters long"),
  body("contact")
    .trim()
    .notEmpty()
    .withMessage("Contact number is required")
    .customSanitizer((value) => value.replace(/[^\d]/g, ""))
    .isLength({ min: 10, max: 15 })
    .withMessage("Contact number must contain between 10 and 15 digits"),
  body("isSeller").isBoolean().withMessage("isSeller must be a boolean"),

  validateRequest,
];

export const loginValidator = [
  body("email")
    .trim()
    .isEmail()
    .withMessage("Valid email is required")
    .normalizeEmail(),
  body("password")
    .isString()
    .isLength({ min: 6, max: 128 })
    .withMessage("Password must be at least 6 characters long"),

  validateRequest,
];
