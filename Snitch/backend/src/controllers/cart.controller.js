import cartModel from "../models/cart.model.js";
import productModel from "../models/product.model.js";
import { MAX_QUANTITY } from "../validator/cart.validator.js";

const PUBLISHED = { $or: [{ status: "published" }, { status: { $exists: false } }] };

const sameId = (a, b) => (a ? a.toString() : null) === (b ? b.toString() : null);

/** Matches a cart line by product and variant; a line without a variant is the product itself. */
const isLine = (item, productId, variantId) =>
    sameId(item.product, productId) && sameId(item.variant, variantId || null);

/** Stock for the product or one of its variants. `Infinity` when the seller does not track it. */
function availableStock(product, variant) {
    if (variant) return Number.isFinite(variant.stock) ? variant.stock : 0;
    return Number.isFinite(product.stock) ? product.stock : Infinity;
}

/** Variant attributes and images are added so the cart can show which option was picked. */
function serializeCart(cart) {
    if (!cart) return { cart: null, totalPrice: 0 };

    const items = cart.items
        .filter((item) => item.product)
        .map((item) => {
            const plain = item.toObject();
            const variant = item.variant
                ? item.product.variants?.find((v) => sameId(v._id, item.variant))
                : null;
            const { variants: _variants, ...product } = plain.product;

            return {
                ...plain,
                product,
                variant: variant
                    ? {
                        _id: variant._id,
                        attributes: variant.attributes ? Object.fromEntries(variant.attributes) : {},
                        images: variant.images,
                        stock: variant.stock,
                    }
                    : null,
            };
        });

    const totalPrice = items.reduce((sum, item) => sum + (item.price?.amount || 0) * item.quantity, 0);
    return { cart: { _id: cart._id, user: cart.user, items }, totalPrice };
}

async function loadCart(userId) {
    return cartModel.findOne({ user: userId }).populate("items.product", "title images price variants");
}

async function sendCart(res, userId, message, status = 200) {
    const { cart, totalPrice } = serializeCart(await loadCart(userId));
    return res.status(status).json({ message, success: true, cart, totalPrice });
}

async function addItem(req, res) {
    const { productId, variantId } = req.params;
    const quantity = req.body.quantity ?? 1;

    const product = await productModel.findOne({ _id: productId, ...PUBLISHED });
    if (!product) {
        return res.status(404).json({ message: "Product not found", success: false });
    }

    const variant = variantId ? product.variants.id(variantId) : null;
    if (variantId && !variant) {
        return res.status(404).json({ message: "Variant not found", success: false });
    }

    const cart = (await cartModel.findOne({ user: req.user._id })) || new cartModel({ user: req.user._id, items: [] });
    const line = cart.items.find((item) => isLine(item, productId, variantId));
    const nextQuantity = (line?.quantity || 0) + quantity;

    if (nextQuantity > availableStock(product, variant)) {
        return res.status(400).json({ message: "Stock is not available", success: false });
    }
    if (nextQuantity > MAX_QUANTITY) {
        return res.status(400).json({ message: `You can add up to ${MAX_QUANTITY} of one item`, success: false });
    }

    // The price is always taken from the product on the server, never from the request.
    const price = variant?.price?.amount != null ? variant.price : product.price;

    if (line) {
        line.quantity = nextQuantity;
        line.price = price;
    } else {
        cart.items.push({ product: productId, variant: variant?._id, quantity, price });
    }

    await cart.save();
    return sendCart(res, req.user._id, "Cart updated successfully", line ? 200 : 201);
}

async function changeQuantity(req, res, delta) {
    const { productId, variantId } = req.params;

    const cart = await cartModel.findOne({ user: req.user._id });
    const line = cart?.items.find((item) => isLine(item, productId, variantId));
    if (!line) {
        return res.status(404).json({ message: "Item not found in cart", success: false });
    }

    if (delta > 0) {
        const product = await productModel.findById(productId);
        const variant = variantId ? product?.variants.id(variantId) : null;
        if (!product || (variantId && !variant)) {
            return res.status(404).json({ message: "Product not found", success: false });
        }
        if (line.quantity + delta > Math.min(availableStock(product, variant), MAX_QUANTITY)) {
            return res.status(400).json({ message: "Stock limit reached", success: false });
        }
    }

    line.quantity += delta;
    if (line.quantity <= 0) {
        cart.items.pull(line._id);
    }

    await cart.save();
    return sendCart(res, req.user._id, delta > 0 ? "Quantity incremented" : "Quantity decremented");
}

const handle = (fn) => async (req, res) => {
    try {
        return await fn(req, res);
    } catch (error) {
        console.error("cart request failed:", error.message);
        return res.status(500).json({ message: "Internal server error", success: false });
    }
};

export const addToCart = handle(addItem);
export const addToCartNoVariant = handle(addItem);
export const incrementCartItem = handle((req, res) => changeQuantity(req, res, 1));
export const incrementCartItemNoVariant = incrementCartItem;
export const decrementCartItem = handle((req, res) => changeQuantity(req, res, -1));
export const decrementCartItemNoVariant = decrementCartItem;

export const getCart = handle((req, res) => sendCart(res, req.user._id, "Cart fetched successfully"));

export const clearCart = handle(async (req, res) => {
    await cartModel.findOneAndUpdate({ user: req.user._id }, { $set: { items: [] } });
    return res.status(200).json({ message: "Cart cleared successfully", success: true });
});
