"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.clearCart = exports.removeItem = exports.updateItem = exports.addItemToCart = exports.getCart = void 0;
const prisma_1 = __importDefault(require("../prisma"));
const getCart = async (req, res) => {
    try {
        const userId = req.user?.id;
        let cart = await prisma_1.default.cart.findUnique({
            where: { userId },
        });
        if (!cart) {
            cart = await prisma_1.default.cart.create({
                data: { userId },
            });
        }
        const items = await prisma_1.default.cartItem.findMany({
            where: { cartId: cart.id },
            include: { product: true },
            orderBy: { product: { name: 'asc' } }
        });
        const total = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
        res.status(200).json({
            message: 'Cart retrieved successfully',
            data: { id: cart.id, items, total }
        });
    }
    catch (error) {
        console.error('getCart failed:', error);
        res.status(500).json({
            error: 'Something went wrong'
        });
    }
};
exports.getCart = getCart;
const addItemToCart = async (req, res) => {
    try {
        const userId = req.user?.id;
        const { productId, quantity } = req.body;
        const product = await prisma_1.default.product.findUnique({
            where: { id: productId }
        });
        if (!product) {
            return res.status(404).json({
                error: 'Product not found'
            });
        }
        let cart = await prisma_1.default.cart.findUnique({
            where: { userId },
        });
        if (!cart) {
            cart = await prisma_1.default.cart.create({
                data: { userId },
            });
        }
        const existingCartItem = await prisma_1.default.cartItem.findFirst({
            where: { cartId: cart.id, productId }
        });
        const newQuantity = (existingCartItem?.quantity ?? 0) + quantity;
        if (newQuantity > product.stock) {
            return res.status(400).json({
                error: 'Quantity exceeds available stock'
            });
        }
        let cartItem;
        if (existingCartItem) {
            cartItem = await prisma_1.default.cartItem.update({
                where: { id: existingCartItem.id },
                data: { quantity: newQuantity },
                include: { product: true }
            });
        }
        else {
            cartItem = await prisma_1.default.cartItem.create({
                data: { cartId: cart.id, productId, quantity },
                include: { product: true }
            });
        }
        res.status(200).json({
            message: 'Item added to cart successfully',
            data: cartItem
        });
    }
    catch (error) {
        console.error('addItemToCart failed:', error);
        res.status(500).json({
            error: 'Something went wrong'
        });
    }
};
exports.addItemToCart = addItemToCart;
const updateItem = async (req, res) => {
    try {
        const userId = req.user?.id;
        const productId = String(req.params.productId);
        const { quantity } = req.body;
        const cart = await prisma_1.default.cart.findUnique({
            where: { userId }
        });
        if (!cart) {
            return res.status(404).json({
                error: 'Item is not in your cart'
            });
        }
        const item = await prisma_1.default.cartItem.findUnique({
            where: { cartId_productId: { cartId: cart.id, productId } },
            include: { product: true },
        });
        if (!item) {
            return res.status(404).json({
                error: 'Item is not in your cart'
            });
        }
        if (quantity > item.product.stock) {
            return res.status(400).json({
                error: `Only ${item.product.stock} in stock`
            });
        }
        const updated = await prisma_1.default.cartItem.update({
            where: { id: item.id },
            data: { quantity },
            include: { product: true },
        });
        res.status(200).json({
            message: 'Item updated successfully',
            data: updated
        });
    }
    catch (error) {
        console.error('updateItem failed:', error);
        res.status(500).json({
            error: 'Something went wrong',
        });
    }
};
exports.updateItem = updateItem;
const removeItem = async (req, res) => {
    try {
        const userId = req.user?.id;
        const productId = String(req.params.productId);
        const cart = await prisma_1.default.cart.findUnique({
            where: { userId }
        });
        if (!cart) {
            return res.status(404).json({
                error: 'Item is not in your cart'
            });
        }
        const item = await prisma_1.default.cartItem.findUnique({
            where: { cartId_productId: { cartId: cart.id, productId } },
        });
        if (!item) {
            return res.status(404).json({
                error: 'Item is not in your cart'
            });
        }
        await prisma_1.default.cartItem.delete({
            where: { id: item.id }
        });
        res.status(200).json({
            message: 'Item removed from cart successfully'
        });
    }
    catch (error) {
        console.error('removeItem failed:', error);
        res.status(500).json({
            error: 'Something went wrong',
        });
    }
};
exports.removeItem = removeItem;
const clearCart = async (req, res) => {
    try {
        const userId = req.user?.id;
        await prisma_1.default.cartItem.deleteMany({
            where: { cart: { userId } }
        });
        res.status(200).json({
            message: 'Cart cleared successfully'
        });
    }
    catch (error) {
        console.error('clearCart failed:', error);
        res.status(500).json({
            error: 'Something went wrong',
        });
    }
};
exports.clearCart = clearCart;
