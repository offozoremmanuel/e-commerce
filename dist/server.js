"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
require("./cloudinary");
const app_1 = __importDefault(require("./app"));
const prisma_1 = __importDefault(require("./prisma"));
const port = process.env.PORT || 3002;
async function start() {
    try {
        await prisma_1.default.$connect();
        console.log('Connected to database');
    }
    catch (error) {
        console.error('Database connection failed:', error);
    }
    app_1.default.listen(port, () => {
        console.log(`Listening on port: ${port}`);
    });
}
start();
