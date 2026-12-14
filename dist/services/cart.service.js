"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadCart = exports.getOrCreateCart = void 0;
const prisma_1 = __importDefault(require("../prisma"));
const getOrCreateCart = (userId) => prisma_1.default.cart.upsert({ where: { userId }, update: {}, create: { userId } });
exports.getOrCreateCart = getOrCreateCart;
const loadCart = async (userId) => {
    const cart = await (0, exports.getOrCreateCart)(userId);
    const items = await prisma_1.default.cartItem.findMany({
        where: { cartId: cart.id },
        include: { product: true },
        orderBy: { product: { name: 'asc' } },
    });
    const total = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
    return { id: cart.id, items, total };
};
exports.loadCart = loadCart;
