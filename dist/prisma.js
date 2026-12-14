"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient({
    omit: { user: { password: true, otpHash: true } },
});
exports.default = prisma;
