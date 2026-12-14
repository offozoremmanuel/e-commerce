"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.settlePayment = exports.verifyPayment = exports.initializePayment = void 0;
const prisma_1 = __importDefault(require("../prisma"));
const PAYSTACK_URL = 'https://api.paystack.co';
const initializePayment = async (email, amount, reference, method) => {
    const response = await fetch(`${PAYSTACK_URL}/transaction/initialize`, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            email,
            amount,
            currency: 'NGN',
            reference,
            // callback_url: process.env.PAYSTACK_CALLBACK_URL,
            channels: method === 'CARD' ? ['card'] : ['bank_transfer'],
        }),
    });
    const result = await response.json();
    if (!response.ok || !result.status) {
        throw new Error(result.message || 'Could not start the payment');
    }
    return result.data;
};
exports.initializePayment = initializePayment;
const verifyPayment = async (reference) => {
    const response = await fetch(`${PAYSTACK_URL}/transaction/verify/${encodeURIComponent(reference)}`, { headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` } });
    const result = await response.json();
    if (!response.ok || !result.status) {
        throw new Error(result.message || 'Could not verify the payment');
    }
    return result.data;
};
exports.verifyPayment = verifyPayment;
// Asks Paystack whether the payment really succeeded, then marks the order as paid
const settlePayment = async (reference) => {
    const orderId = reference.slice(0, 36);
    const order = await prisma_1.default.order.findUnique({ where: { id: orderId } });
    if (!order || !reference.startsWith(`${order.id}-`)) {
        return null;
    }
    if (order.paymentStatus === 'PAID') {
        return order;
    }
    const payment = await (0, exports.verifyPayment)(reference);
    console.log(`Paystack ${reference}: status=${payment.status}, amount=${payment.amount}, order total=${order.total}`);
    if (payment.status === 'success' && payment.amount === order.total) {
        return prisma_1.default.order.update({
            where: { id: order.id },
            data: { paymentStatus: 'PAID' },
        });
    }
    if (payment.status === 'failed' && order.paymentStatus === 'PENDING') {
        return prisma_1.default.order.update({
            where: { id: order.id },
            data: { paymentStatus: 'FAILED' },
        });
    }
    return order;
};
exports.settlePayment = settlePayment;
