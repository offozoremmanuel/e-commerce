"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.paymentStatusSchema = exports.resetPasswordSchema = exports.referenceParamSchema = exports.orderStatusSchema = exports.updateCartItemSchema = exports.addCartItemSchema = exports.productQuerySchema = exports.updateProductSchema = exports.createProductSchema = exports.categorySchema = exports.productIdParamSchema = exports.idParamSchema = exports.loginSchema = exports.signupSchema = void 0;
const joi_1 = __importDefault(require("joi"));
const uuid = joi_1.default.string().uuid();
exports.signupSchema = joi_1.default.object({
    name: joi_1.default.string().trim().min(2).max(50).required(),
    email: joi_1.default.string().trim().lowercase().email({ tlds: { allow: false } }).required(),
    password: joi_1.default.string()
        .min(8)
        .max(72)
        .pattern(/^(?=.*[A-Za-z])(?=.*\d).+$/)
        .required()
        .messages({
        'string.pattern.base': 'password must contain at least one letter and one number',
    }),
});
exports.loginSchema = joi_1.default.object({
    email: joi_1.default.string().trim().lowercase().email({ tlds: { allow: false } }).required(),
    password: joi_1.default.string().required(),
});
exports.idParamSchema = joi_1.default.object({ id: uuid.required() });
exports.productIdParamSchema = joi_1.default.object({ productId: uuid.required() });
exports.categorySchema = joi_1.default.object({
    name: joi_1.default.string().trim().min(2).max(50).required(),
});
exports.createProductSchema = joi_1.default.object({
    name: joi_1.default.string().trim().min(2).max(100).required(),
    description: joi_1.default.string().trim().max(1000).allow('', null),
    price: joi_1.default.number().integer().min(0).required(),
    stock: joi_1.default.number().integer().min(0).default(0),
    imageUrl: joi_1.default.string().uri().required(),
    categoryId: uuid.required(),
});
exports.updateProductSchema = joi_1.default.object({
    name: joi_1.default.string().trim().min(2).max(100),
    description: joi_1.default.string().trim().max(1000).allow('', null),
    price: joi_1.default.number().integer().min(0),
    stock: joi_1.default.number().integer().min(0),
    imageUrl: joi_1.default.string().uri(),
    categoryId: uuid,
}).min(1);
exports.productQuerySchema = joi_1.default.object({
    page: joi_1.default.number().integer().min(1),
    limit: joi_1.default.number().integer().min(1).max(50),
    search: joi_1.default.string().trim().max(100),
    categoryId: uuid,
});
exports.addCartItemSchema = joi_1.default.object({
    productId: uuid.required(),
    quantity: joi_1.default.number().integer().min(1).max(100).default(1),
});
exports.updateCartItemSchema = joi_1.default.object({
    quantity: joi_1.default.number().integer().min(1).max(100).required(),
});
exports.orderStatusSchema = joi_1.default.object({
    status: joi_1.default.string().valid('PAID', 'SHIPPED', 'PENDING', 'CANCELLED', 'DELIVERED').required(),
});
exports.referenceParamSchema = joi_1.default.object({
    reference: joi_1.default.string().trim().max(120).required(),
});
exports.resetPasswordSchema = joi_1.default.object({
    email: joi_1.default.string().trim().lowercase().email({ tlds: { allow: false } }).required(),
    otp: joi_1.default.alternatives().try(joi_1.default.string(), joi_1.default.number()).required(),
    newPassword: joi_1.default.string()
        .min(8)
        .max(72)
        .pattern(/^(?=.*[A-Za-z])(?=.*\d).+$/)
        .required()
        .messages({
        'string.pattern.base': 'password must contain at least one letter and one number',
    }),
});
exports.paymentStatusSchema = joi_1.default.object({
    paymentStatus: joi_1.default.string().valid('PAID', 'FAILED', 'REFUNDED').required(),
});
