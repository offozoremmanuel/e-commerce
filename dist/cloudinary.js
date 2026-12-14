"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadImage = void 0;
const cloudinary_1 = require("cloudinary");
const promises_1 = __importDefault(require("fs/promises"));
cloudinary_1.v2.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});
// console.log('Cloudinary config:', {
//     cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
//     api_key: process.env.CLOUDINARY_API_KEY,
//     api_secret_loaded: Boolean(process.env.CLOUDINARY_API_SECRET),
// });
const uploadImage = async (filePath) => {
    try {
        const result = await cloudinary_1.v2.uploader.upload(filePath, { folder: 'products' });
        return result.secure_url;
    }
    finally {
        await promises_1.default.unlink(filePath).catch(() => { });
    }
};
exports.uploadImage = uploadImage;
