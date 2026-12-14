"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteCategory = exports.updateCategory = exports.getCategory = exports.getCategories = exports.createCategory = void 0;
const prisma_1 = __importDefault(require("../prisma"));
const createCategory = async (req, res) => {
    try {
        const { name } = req.body;
        if (!name) {
            return res.status(400).json({
                error: 'Name is required'
            });
        }
        const existing = await prisma_1.default.category.findUnique({
            where: { name: name.trim() }
        });
        if (existing) {
            return res.status(400).json({
                error: 'Category already exists'
            });
        }
        const category = await prisma_1.default.category.create({
            data: { name: name.trim() },
        });
        res.status(201).json({
            message: 'Category created successfully',
            data: category
        });
    }
    catch (error) {
        res.status(500).json({
            error: 'Something went wrong'
        });
    }
};
exports.createCategory = createCategory;
const getCategories = async (_req, res) => {
    try {
        const categories = await prisma_1.default.category.findMany({
            orderBy: { name: 'asc' }
        });
        res.status(200).json({
            message: 'Categories retrieved successfully',
            data: categories
        });
    }
    catch (error) {
        res.status(500).json({
            error: 'Something went wrong'
        });
    }
};
exports.getCategories = getCategories;
const getCategory = async (req, res) => {
    try {
        const category = await prisma_1.default.category.findUnique({
            where: { id: String(req.params.id) },
            include: { products: true }
        });
        if (!category) {
            return res.status(404).json({
                error: 'Category not found'
            });
        }
        res.status(200).json({
            message: 'Category retrieved successfully',
            data: category
        });
    }
    catch (error) {
        res.status(500).json({
            error: 'Something went wrong'
        });
    }
};
exports.getCategory = getCategory;
const updateCategory = async (req, res) => {
    try {
        const { name } = req.body;
        if (!name) {
            return res.status(400).json({
                error: 'Name is required'
            });
        }
        const category = await prisma_1.default.category.findUnique({
            where: { id: String(req.params.id) }
        });
        if (!category) {
            return res.status(404).json({
                error: 'Category not found'
            });
        }
        const existing = await prisma_1.default.category.findUnique({
            where: { name: name.trim() }
        });
        if (existing && existing.id !== String(req.params.id)) {
            return res.status(400).json({
                error: 'Category with this name already exists'
            });
        }
        const updatedCategory = await prisma_1.default.category.update({
            where: { id: String(req.params.id) },
            data: { name: name.trim() }
        });
        res.status(200).json({
            message: 'Category updated successfully',
            data: updatedCategory
        });
    }
    catch (error) {
        res.status(500).json({
            error: 'Something went wrong'
        });
    }
};
exports.updateCategory = updateCategory;
const deleteCategory = async (req, res) => {
    try {
        const category = await prisma_1.default.category.findUnique({
            where: { id: String(req.params.id) }
        });
        if (!category) {
            return res.status(404).json({
                error: 'Category not found'
            });
        }
        const products = await prisma_1.default.product.findMany({
            where: { categoryId: String(req.params.id) }
        });
        if (products.length > 0) {
            return res.status(400).json({
                error: 'Cannot delete category with associated products'
            });
        }
        await prisma_1.default.category.delete({
            where: { id: String(req.params.id) }
        });
        res.status(200).json({
            message: 'Category deleted successfully'
        });
    }
    catch (error) {
        res.status(500).json({
            error: 'Something went wrong'
        });
    }
};
exports.deleteCategory = deleteCategory;
