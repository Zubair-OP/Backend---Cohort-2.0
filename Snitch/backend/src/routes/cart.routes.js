import express from "express";
import { authenticateBuyer } from "../middleware/auth.middlleware.js";
import {
    addToCart,
    addToCartNoVariant,
    getCart,
    clearCart,
    incrementCartItem,
    incrementCartItemNoVariant,
    decrementCartItem,
    decrementCartItemNoVariant,
} from "../controllers/cart.controller.js";
import { addToCartValidator, addToCartNoVariantValidator, cartItemParamsValidator } from "../validator/cart.validator.js";

const router = express.Router();

// With variant
router.post('/add/:productId/:variantId', authenticateBuyer, addToCartValidator, addToCart);
router.patch('/increment/:productId/:variantId', authenticateBuyer, cartItemParamsValidator, incrementCartItem);
router.patch('/decrement/:productId/:variantId', authenticateBuyer, cartItemParamsValidator, decrementCartItem);

// Without variant (products with no variants)
router.post('/add/:productId', authenticateBuyer, addToCartNoVariantValidator, addToCartNoVariant);
router.patch('/increment/:productId', authenticateBuyer, cartItemParamsValidator, incrementCartItemNoVariant);
router.patch('/decrement/:productId', authenticateBuyer, cartItemParamsValidator, decrementCartItemNoVariant);

router.get('/get', authenticateBuyer, getCart);
router.delete('/clear', authenticateBuyer, clearCart);

export default router;
