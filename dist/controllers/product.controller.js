"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteProduct = exports.updateProduct = exports.getProduct = exports.getProducts = exports.createProduct = void 0;
const prisma_1 = __importDefault(require("../prisma"));
const cloudinary_1 = require("../cloudinary");
const createProduct = async (req, res) => {
    try {
        const { name, description, price, stock, categoryId } = req.body;
        if (!req.file) {
            return res.status(400).json({
                error: 'image is required'
            });
        }
        if (!name || price === undefined || !categoryId) {
            return res.status(400).json({
                error: 'name, price and categoryId are required'
            });
        }
        if (!Number.isInteger(Number(price)) || Number(price) < 0) {
            return res.status(400).json({
                error: 'Price must be a whole number (in kobo)'
            });
        }
        if (stock !== undefined && (!Number.isInteger(Number(stock)) || Number(stock) < 0)) {
            return res.status(400).json({
                error: 'stock must be a whole number, 0 or more'
            });
        }
        const existingCategory = await prisma_1.default.category.findUnique({
            where: { id: String(categoryId) }
        });
        if (!existingCategory) {
            return res.status(404).json({
                error: 'Category not found'
            });
        }
        const imageUrl = await (0, cloudinary_1.uploadImage)(req.file.path);
        const product = await prisma_1.default.product.create({
            data: {
                name: String(name).trim(),
                description: description ?? null,
                price: Number(price),
                stock: stock !== undefined ? Number(stock) : 0,
                imageUrl,
                categoryId: String(categoryId)
            }
        });
        res.status(201).json({
            message: 'Product created successfully',
            data: product
        });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({
            error: 'Something went wrong'
        });
    }
};
exports.createProduct = createProduct;
const getProducts = async (req, res) => {
    try {
        const search = typeof req.query.search === 'string' ? req.query.search.trim() : undefined;
        const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId : undefined;
        const where = {
            ...(categoryId && { categoryId }),
            ...(search && {
                AND: search.split(/\s+/).map((word) => ({
                    name: { contains: word, mode: 'insensitive' },
                })),
            }),
        };
        const products = await prisma_1.default.product.findMany({
            where,
            include: { category: { select: { id: true, name: true } } },
            orderBy: { createdAt: 'desc' },
        });
        res.status(200).json({
            message: 'Products retrieved successfully',
            data: products,
        });
    }
    catch (error) {
        console.error('getProducts failed:', error);
        res.status(500).json({
            error: 'Something went wrong'
        });
    }
};
exports.getProducts = getProducts;
const getProduct = async (req, res) => {
    try {
        const product = await prisma_1.default.product.findUnique({
            where: { id: String(req.params.id) },
            include: { category: { select: { id: true, name: true } } },
        });
        if (!product) {
            return res.status(404).json({
                error: 'Product not found'
            });
        }
        res.status(200).json({
            message: 'Product retrieved successfully',
            data: product,
        });
    }
    catch (error) {
        res.status(500).json({
            error: 'Something went wrong'
        });
    }
};
exports.getProduct = getProduct;
const updateProduct = async (req, res) => {
    try {
        const id = String(req.params.id);
        const existingProduct = await prisma_1.default.product.findUnique({
            where: { id }
        });
        if (!existingProduct) {
            return res.status(404).json({
                error: 'Product not found'
            });
        }
        if (req.body.categoryId) {
            const existingCategory = await prisma_1.default.category.findUnique({
                where: { id: req.body.categoryId },
            });
            if (!existingCategory) {
                return res.status(404).json({
                    error: 'Category does not exist'
                });
            }
        }
        const updatedProduct = await prisma_1.default.product.update({
            where: { id },
            data: { ...req.body }
        });
        res.status(200).json({
            message: 'Product updated successfully',
            data: updatedProduct,
        });
    }
    catch (error) {
        res.status(500).json({
            error: 'Something went wrong'
        });
    }
};
exports.updateProduct = updateProduct;
const deleteProduct = async (req, res) => {
    try {
        const id = String(req.params.id);
        const product = await prisma_1.default.product.findUnique({
            where: { id }
        });
        if (!product) {
            return res.status(404).json({
                error: 'Product not found'
            });
        }
        const orderCount = await prisma_1.default.orderItem.count({
            where: { productId: id }
        });
        if (orderCount > 0) {
            return res.status(400).json({
                error: 'Cannot delete product that has been ordered'
            });
        }
        await prisma_1.default.$transaction([
            prisma_1.default.cartItem.deleteMany({
                where: { productId: id }
            }),
            prisma_1.default.product.delete({
                where: { id }
            })
        ]);
        res.status(200).json({
            message: 'Product deleted successfully'
        });
    }
    catch (error) {
        res.status(500).json({
            error: 'Something went wrong'
        });
    }
};
exports.deleteProduct = deleteProduct;
