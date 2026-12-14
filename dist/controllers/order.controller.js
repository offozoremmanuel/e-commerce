"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.cancelOrder = exports.updateOrderStatus = exports.getAllOrders = exports.getOrder = exports.getMyOrders = exports.updatePaymentStatus = exports.confirmPayment = exports.payForOrder = exports.userCheckout = void 0;
const prisma_1 = __importDefault(require("../prisma"));
const paystack_service_1 = require("../services/paystack.service");
const userCheckout = async (req, res) => {
    try {
        const userId = req.user?.id;
        const { fullName, phone, address, state, lga, paymentMethod } = req.body;
        const cart = await prisma_1.default.cart.findUnique({
            where: { userId },
            include: { items: { include: { product: true } } },
        });
        if (!cart || cart.items.length === 0) {
            return res.status(400).json({
                error: 'Your cart is empty'
            });
        }
        for (const item of cart.items) {
            if (item.quantity > item.product.stock) {
                return res.status(400).json({
                    error: `Not enough stock for ${item.product.name}`
                });
            }
        }
        const total = cart.items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
        const [order] = await prisma_1.default.$transaction([
            prisma_1.default.order.create({
                data: {
                    userId,
                    total,
                    shippingName: fullName,
                    shippingPhone: phone,
                    shippingAddress: address,
                    shippingState: state,
                    shippingLga: lga,
                    paymentMethod,
                    items: {
                        create: cart.items.map((item) => ({
                            productId: item.productId,
                            quantity: item.quantity,
                            price: item.product.price,
                        })),
                    },
                },
                include: {
                    items: {
                        include: { product: { select: { id: true, name: true, imageUrl: true } } },
                    },
                },
            }),
            ...cart.items.map((item) => prisma_1.default.product.update({
                where: { id: item.productId },
                data: { stock: { decrement: item.quantity } },
            })),
            prisma_1.default.cartItem.deleteMany({ where: { cartId: cart.id } }),
        ]);
        let payment = null;
        if (paymentMethod !== 'CASH_ON_DELIVERY') {
            try {
                const user = await prisma_1.default.user.findUnique({ where: { id: userId } });
                if (user) {
                    const reference = `${order.id}-${Date.now()}`;
                    const started = await (0, paystack_service_1.initializePayment)(user.email, order.total, reference, paymentMethod);
                    await prisma_1.default.order.update({
                        where: { id: order.id },
                        data: { paymentReference: reference },
                    });
                    payment = { authorizationUrl: started.authorization_url, reference };
                }
            }
            catch (error) {
                console.error('Could not start the payment:', error);
            }
        }
        res.status(201).json({
            message: 'Order created successfully',
            data: { order, payment }
        });
    }
    catch (error) {
        console.error('checkout failed:', error);
        res.status(500).json({
            error: 'Something went wrong'
        });
    }
};
exports.userCheckout = userCheckout;
const payForOrder = async (req, res) => {
    try {
        const userId = req.user?.id;
        const id = String(req.params.id);
        const order = await prisma_1.default.order.findUnique({
            where: { id },
            include: { user: { select: { email: true } } },
        });
        if (!order || order.userId !== userId) {
            return res.status(404).json({
                error: 'Order not found'
            });
        }
        if (order.status === 'CANCELLED') {
            return res.status(400).json({
                error: 'A cancelled order cannot be paid for'
            });
        }
        if (order.paymentStatus === 'PAID') {
            return res.status(400).json({
                error: 'This order has already been paid for'
            });
        }
        if (order.paymentMethod === 'CASH_ON_DELIVERY') {
            return res.status(400).json({
                error: 'This order is paid on delivery'
            });
        }
        const reference = `${order.id}-${Date.now()}`;
        const started = await (0, paystack_service_1.initializePayment)(order.user.email, order.total, reference, order.paymentMethod);
        await prisma_1.default.order.update({
            where: { id },
            data: { paymentReference: reference },
        });
        res.status(200).json({
            authorizationUrl: started.authorization_url,
            reference,
        });
    }
    catch (error) {
        console.error('payForOrder failed:', error);
        res.status(500).json({
            error: 'Something went wrong'
        });
    }
};
exports.payForOrder = payForOrder;
const confirmPayment = async (req, res) => {
    try {
        const user = req.user;
        const reference = String(req.params.reference);
        const existing = await prisma_1.default.order.findUnique({
            where: { id: reference.slice(0, 36) },
        });
        if (!existing ||
            !reference.startsWith(`${existing.id}-`) ||
            (user.role !== 'ADMIN' && existing.userId !== user.id)) {
            return res.status(404).json({
                error: 'Payment not found'
            });
        }
        const order = await (0, paystack_service_1.settlePayment)(reference);
        const paid = order?.paymentStatus === 'PAID';
        res.status(200).json({
            message: paid ? 'Payment confirmed' : 'Payment has not been completed',
            data: order,
        });
    }
    catch (error) {
        res.status(500).json({
            error: 'Something went wrong'
        });
    }
};
exports.confirmPayment = confirmPayment;
const updatePaymentStatus = async (req, res) => {
    try {
        const id = String(req.params.id);
        const { paymentStatus } = req.body;
        const order = await prisma_1.default.order.findUnique({ where: { id } });
        if (!order) {
            return res.status(404).json({
                error: 'Order not found'
            });
        }
        if (paymentStatus === 'PAID' && order.status === 'CANCELLED') {
            return res.status(400).json({
                error: 'A cancelled order cannot be marked as paid'
            });
        }
        if (paymentStatus === 'REFUNDED' && order.paymentStatus !== 'PAID') {
            return res.status(400).json({
                error: 'Only a paid order can be refunded'
            });
        }
        const updated = await prisma_1.default.order.update({
            where: { id },
            data: { paymentStatus },
        });
        res.status(200).json({
            message: 'Payment status updated successfully',
            data: updated
        });
    }
    catch (error) {
        console.error('updatePaymentStatus failed:', error);
        res.status(500).json({
            error: 'Something went wrong'
        });
    }
};
exports.updatePaymentStatus = updatePaymentStatus;
const getMyOrders = async (req, res) => {
    try {
        const userId = req.user?.id;
        const orders = await prisma_1.default.order.findMany({
            where: { userId },
            include: {
                items: {
                    include: { product: { select: { id: true, name: true, description: true, categoryId: true, imageUrl: true, } } },
                },
            },
            orderBy: { createdAt: 'desc' },
        });
        res.status(200).json({
            message: 'Orders retrieved successfully',
            data: orders
        });
    }
    catch (error) {
        console.log(error.message);
        res.status(500).json({
            error: 'Something went wrong'
        });
    }
};
exports.getMyOrders = getMyOrders;
const getOrder = async (req, res) => {
    try {
        const user = req.user;
        const order = await prisma_1.default.order.findUnique({
            where: { id: String(req.params.id) },
            include: {
                items: {
                    include: { product: { select: { id: true, name: true, description: true, categoryId: true, imageUrl: true, } } },
                },
            },
        });
        if (!order || (user.role !== 'ADMIN' && order.userId !== user.id)) {
            return res.status(404).json({
                error: 'Order not found'
            });
        }
        res.status(200).json({
            message: 'Order retrieved successfully',
            data: order
        });
    }
    catch (error) {
        console.log(error.message);
        res.status(500).json({
            error: 'Something went wrong'
        });
    }
};
exports.getOrder = getOrder;
const getAllOrders = async (_req, res) => {
    try {
        const orders = await prisma_1.default.order.findMany({
            include: {
                user: { select: { id: true, name: true, email: true } },
                items: {
                    include: { product: { select: { id: true, name: true, description: true, categoryId: true, imageUrl: true, } } },
                },
            },
            orderBy: { createdAt: 'desc' },
        });
        res.status(200).json({
            message: 'Orders retrieved successfully',
            data: orders
        });
    }
    catch (error) {
        console.log(error.message);
        res.status(500).json({
            error: 'Something went wrong'
        });
    }
};
exports.getAllOrders = getAllOrders;
const updateOrderStatus = async (req, res) => {
    try {
        const id = String(req.params.id);
        const order = await prisma_1.default.order.findUnique({
            where: { id }
        });
        if (!order) {
            return res.status(404).json({
                error: 'Order not found'
            });
        }
        const updated = await prisma_1.default.order.update({
            where: { id },
            data: { status: req.body.status },
            include: {
                items: {
                    include: { product: { select: { id: true, name: true, description: true, categoryId: true, imageUrl: true, } } },
                }
            }
        });
        res.status(200).json({
            message: 'Order status updated successfully',
            data: updated
        });
    }
    catch (error) {
        console.log(error.message);
        res.status(500).json({
            error: 'Something went wrong'
        });
    }
};
exports.updateOrderStatus = updateOrderStatus;
const cancelOrder = async (req, res) => {
    try {
        const user = req.user;
        const id = String(req.params.id);
        const order = await prisma_1.default.order.findUnique({
            where: { id },
            include: { items: true }
        });
        if (!order || (user.role !== 'ADMIN' && order.userId !== user.id)) {
            return res.status(404).json({
                error: 'Order not found'
            });
        }
        if (order.status !== 'PENDING') {
            return res.status(400).json({
                error: 'Only pending orders can be cancelled'
            });
        }
        await prisma_1.default.$transaction([
            ...order.items.map((item) => prisma_1.default.product.update({
                where: { id: item.productId },
                data: { stock: { increment: item.quantity } },
            })),
            prisma_1.default.order.update({
                where: { id },
                data: { status: 'CANCELLED' }
            }),
        ]);
        const updated = await prisma_1.default.order.findUnique({
            where: { id },
            include: {
                items: {
                    include: { product: { select: { id: true, name: true, description: true, categoryId: true, imageUrl: true, } } },
                },
            },
        });
        res.status(200).json({
            message: 'Order cancelled successfully',
            data: updated
        });
    }
    catch (error) {
        console.log(error.message);
        res.status(500).json({
            error: 'Something went wrong',
        });
    }
};
exports.cancelOrder = cancelOrder;
