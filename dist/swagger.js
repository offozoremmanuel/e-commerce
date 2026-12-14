"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.swaggerSpec = void 0;
const swagger_jsdoc_1 = __importDefault(require("swagger-jsdoc"));
exports.swaggerSpec = (0, swagger_jsdoc_1.default)({
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'E-commerce API',
            version: '1.0.0',
            description: 'Backend API for the E-commerce store'
        },
        servers: [
            {
                url: 'https://e-commerce-ovfh.onrender.com',
                description: 'Production Server'
            },
            {
                url: 'http://localhost:5699',
                description: 'Development Server'
            }
        ],
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: 'http',
                    scheme: 'bearer',
                    bearerFormat: 'JWT'
                }
            }
        }
    },
    apis: [
        './src/docs/auth.docs.yaml',
        './src/docs/cart.docs.yaml',
        './src/docs/category.docs.yaml',
        './src/docs/product.docs.yaml',
        './src/docs/order.docs.yaml',
    ]
});
