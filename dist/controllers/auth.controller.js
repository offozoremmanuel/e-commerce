"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.resetPassword = exports.forgotPassword = exports.deleteUserProfile = exports.updateUserProfile = exports.getUserProfile = exports.getUsersProfile = exports.login = exports.resendOtp = exports.verifyUser = exports.signUp = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const prisma_1 = __importDefault(require("../prisma"));
const email_service_1 = require("../services/email.service");
const otp_utils_1 = require("../utils/otp.utils");
const signUp = async (req, res) => {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password) {
            return res.status(400).json({
                error: 'name, email password are required'
            });
        }
        const existing = await prisma_1.default.user.findUnique({
            where: { email: email.toLowerCase() }
        });
        if (existing) {
            return res.status(409).json({
                error: 'Email already exits'
            });
        }
        const hashedPassword = await bcryptjs_1.default.hash(password, 10);
        const { otp, otpHash, otpExpires } = await (0, otp_utils_1.generateOtp)();
        const user = await prisma_1.default.user.create({
            data: {
                name: name.trim(),
                email: email.toLowerCase(),
                password: hashedPassword,
                otpHash,
                otpExpires
            }
        });
        await (0, email_service_1.sendOtpEmail)(user.email, otp, user.name);
        res.status(201).json({
            message: 'User created successfully. Check your email for the OTP',
            data: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    }
    catch {
        res.status(500).json({
            error: 'Something went wrong'
        });
    }
};
exports.signUp = signUp;
const verifyUser = async (req, res) => {
    try {
        const { email, otp } = req.body;
        const existingUser = await prisma_1.default.user.findUnique({
            where: {
                email: email.toLowerCase(),
            },
            omit: { otpHash: false }
        });
        if (!existingUser) {
            return res.status(404).json({
                error: 'User not found',
            });
        }
        if (!existingUser.otpHash || !existingUser.otpExpires) {
            return res.status(400).json({
                error: 'No valid OTP found. Please request a new one.',
            });
        }
        if (Date.now() > existingUser.otpExpires.getTime()) {
            return res.status(400).json({
                error: 'OTP has expired. Please request a new one.',
            });
        }
        const validOtp = await bcryptjs_1.default.compare(String(otp), existingUser.otpHash);
        if (!validOtp) {
            return res.status(400).json({
                error: 'Invalid OTP',
            });
        }
        await prisma_1.default.user.update({
            where: {
                id: existingUser.id,
            },
            data: {
                isVerified: true,
                otpHash: null,
                otpExpires: null,
                otpAttempts: 0,
            },
        });
        return res.status(200).json({
            message: 'Email verified successfully',
        });
    }
    catch (error) {
        console.error('Error verifying user:', error);
        return res.status(500).json({
            error: 'Something went wrong',
        });
    }
};
exports.verifyUser = verifyUser;
const resendOtp = async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) {
            return res.status(400).json({
                error: 'email is required'
            });
        }
        const user = await prisma_1.default.user.findUnique({
            where: { email: email.toLowerCase() }
        });
        if (!user || user.isVerified) {
            return res.status(200).json({
                message: 'If the account exists, a new OTP has been sent'
            });
        }
        const { otp, otpHash, otpExpires } = await (0, otp_utils_1.generateOtp)();
        await prisma_1.default.user.update({
            where: { id: user.id },
            data: { otpHash, otpExpires }
        });
        await (0, email_service_1.sendOtpEmail)(user.email, otp);
        res.status(200).json({
            message: 'If the account exists, a new OTP has been sent'
        });
    }
    catch {
        res.status(500).json({
            error: 'Something went wrong'
        });
    }
};
exports.resendOtp = resendOtp;
const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({
                error: 'email and password are required'
            });
        }
        const user = await prisma_1.default.user.findUnique({
            where: { email: email.toLowerCase() },
            omit: { password: false }
        });
        const validPassword = user && (await bcryptjs_1.default.compare(password, user.password));
        if (!validPassword) {
            return res.status(404).json({
                error: 'Invalid email or password'
            });
        }
        if (!user.isVerified) {
            return res.status(403).json({
                error: 'Please verify your email first'
            });
        }
        const token = jsonwebtoken_1.default.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1d' });
        const Userdata = {
            name: user.name,
            email: user.email,
            role: user.role
        };
        res.status(200).json({
            message: 'Login successful',
            token,
            Userdata
        });
    }
    catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
};
exports.login = login;
const getUsersProfile = async (req, res) => {
    try {
        const users = await prisma_1.default.user.findMany({
            omit: { password: true }
        });
        res.status(200).json({
            message: 'Users profiles retrieved successfully',
            users
        });
    }
    catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
};
exports.getUsersProfile = getUsersProfile;
const getUserProfile = async (req, res) => {
    try {
        const userId = req.user?.id;
        const user = await prisma_1.default.user.findUnique({
            where: { id: userId },
            omit: { password: true }
        });
        if (!user) {
            return res.status(404).json({
                error: 'User not found'
            });
        }
        res.status(200).json({
            message: 'User profile retrieved successfully',
            user
        });
    }
    catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
};
exports.getUserProfile = getUserProfile;
const updateUserProfile = async (req, res) => {
    try {
        const userId = req.user?.id;
        const { name, email, password } = req.body;
        const updateData = {};
        if (name)
            updateData.name = name.trim();
        if (email)
            updateData.email = email.toLowerCase();
        if (password)
            updateData.password = await bcryptjs_1.default.hash(password, 10);
        const user = await prisma_1.default.user.update({
            where: { id: userId },
            data: updateData,
            omit: { password: true }
        });
        res.status(200).json({
            message: 'User profile updated successfully',
            user
        });
    }
    catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
};
exports.updateUserProfile = updateUserProfile;
const deleteUserProfile = async (req, res) => {
    try {
        const userId = req.user?.id;
        await prisma_1.default.user.delete({
            where: { id: userId }
        });
        res.status(200).json({
            message: 'User profile deleted successfully'
        });
    }
    catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
};
exports.deleteUserProfile = deleteUserProfile;
const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;
        const user = await prisma_1.default.user.findUnique({
            where: { email: email.toLowerCase() }
        });
        if (!user) {
            return res.status(404).json({
                error: 'User not found'
            });
        }
        if (user.otpExpires && user.otpExpires.getTime() > Date.now()) {
            return res.status(400).json({
                error: 'OTP already sent. Please check your email.'
            });
        }
        const { otp, otpHash, otpExpires } = await (0, otp_utils_1.generateOtp)();
        await prisma_1.default.user.update({
            where: { id: user.id },
            data: { otpHash, otpExpires, otpAttempts: 0 }
        });
        await (0, email_service_1.sendOtpEmail)(user.email, otp, user.name);
        res.status(200).json({
            message: 'OTP generated successfully'
        });
    }
    catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
};
exports.forgotPassword = forgotPassword;
const resetPassword = async (req, res) => {
    try {
        const email = String(req.body.email).trim().toLowerCase();
        const otp = String(req.body.otp).trim().padStart(6, '0');
        const { newPassword } = req.body;
        const user = await prisma_1.default.user.findUnique({
            where: { email },
            omit: { otpHash: false }
        });
        if (!user || !user.otpHash || !user.otpExpires || user.otpExpires < new Date()) {
            return res.status(400).json({
                error: 'Invalid or expired OTP'
            });
        }
        if (user.otpAttempts >= 5) {
            return res.status(429).json({
                error: 'Too many wrong attempts. Request a new OTP.'
            });
        }
        const validOtp = await bcryptjs_1.default.compare(otp, user.otpHash);
        if (!validOtp) {
            await prisma_1.default.user.update({
                where: { id: user.id },
                data: { otpAttempts: { increment: 1 } }
            });
            return res.status(400).json({
                error: 'Invalid or expired OTP'
            });
        }
        const hashedPassword = await bcryptjs_1.default.hash(newPassword, 10);
        await prisma_1.default.user.update({
            where: { id: user.id },
            data: {
                password: hashedPassword,
                isVerified: true,
                otpHash: null,
                otpExpires: null,
                otpAttempts: 0
            }
        });
        res.status(200).json({
            message: 'Password reset successfully. You can now log in.'
        });
    }
    catch (error) {
        res.status(500).json({
            error: 'Something went wrong'
        });
    }
};
exports.resetPassword = resetPassword;
