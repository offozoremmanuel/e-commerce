"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateOtp = void 0;
const otp_generator_1 = __importDefault(require("otp-generator"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const generateOtp = async () => {
    const otp = otp_generator_1.default.generate(6, {
        digits: true,
        lowerCaseAlphabets: false,
        upperCaseAlphabets: false,
        specialChars: false,
    });
    const otpHash = await bcryptjs_1.default.hash(otp, 10);
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000);
    return { otp, otpHash, otpExpires };
};
exports.generateOtp = generateOtp;
