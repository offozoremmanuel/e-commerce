"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendOtpEmail = exports.sendOrderConfirmationEmail = void 0;
const prisma_1 = __importDefault(require("../prisma"));
const brevo_1 = require("../brevo");
const otp_email_template_1 = require("../utils/otp.email.template");
const formatNaira = (kobo) => `₦${(kobo / 100).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`;
const sendOrderConfirmationEmail = async (userId, order) => {
    try {
        const user = await prisma_1.default.user.findUnique({
            where: { id: userId },
            select: { name: true, email: true },
        });
        if (!user)
            return;
        const rows = order.items
            .map((item) => `<li>${item.product.name} x ${item.quantity} - ${formatNaira(item.price * item.quantity)}</li>`)
            .join('');
        const html = `
            <h2>Thanks for your order, ${user.name}!</h2>
            <p>Order ID: ${order.id}</p>
            <ul>${rows}</ul>
            <p><strong>Total: ${formatNaira(order.total)}</strong></p>
        `;
        await (0, brevo_1.sendEmail)(user.email, 'Order confirmation', html);
    }
    catch (error) {
        console.error('Order confirmation email failed:', error.message);
    }
};
exports.sendOrderConfirmationEmail = sendOrderConfirmationEmail;
const sendOtpEmail = async (to, otp, name) => {
    const html = (0, otp_email_template_1.otpEmailTemplate)(otp, name);
    await (0, brevo_1.sendEmail)(to, 'Your verification code', html);
};
exports.sendOtpEmail = sendOtpEmail;
