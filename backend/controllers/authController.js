const User = require('../models/User');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const nodemailer = require('nodemailer');

const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

// @desc    Register new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
    const { name, email, password } = req.body;

    try {
        if (!name?.trim() || !email?.trim() || typeof password !== 'string' || password.length < 8) {
            return res.status(400).json({ message: 'Name, valid email, and a password of at least 8 characters are required' });
        }
        const normalizedEmail = email.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            return res.status(400).json({ message: 'Enter a valid email address' });
        }
        const userExists = await User.findOne({ email: normalizedEmail });
        if (userExists) {
            return res.status(400).json({ message: 'User already exists' });
        }

        // Public registration never grants privileged roles. Admins can assign roles
        // through the protected user management endpoints.
        const user = await User.create({ name: name.trim(), email: normalizedEmail, password, role: 'staff' });

        if (user) {
            res.status(201).json({
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                token: generateToken(user._id),
            });
        } else {
            res.status(400).json({ message: 'Invalid user data' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Authenticate a user
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
    const { email, password } = req.body;

    try {
        if (!email?.trim() || typeof password !== 'string') {
            return res.status(400).json({ message: 'Email and password are required' });
        }
        const user = await User.findOne({ email: email.trim().toLowerCase() });

        if (user && (await user.matchPassword(password))) {
            if (user.status === 'inactive') {
                return res.status(401).json({ message: 'Account is deactivated. Please contact admin.' });
            }
            res.json({
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                status: user.status,
                token: generateToken(user._id),
            });
        } else {
            res.status(401).json({ message: 'Invalid email or password' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get user profile
// @route   GET /api/auth/profile
// @access  Private
const getUserProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);

        if (user) {
            res.json({
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
            });
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Forgot Password
// @route   POST /api/auth/forgotpassword
// @access  Public
const forgotPassword = async (req, res) => {
    const { email } = req.body;

    try {
        if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS || !process.env.EMAIL_FROM || (!process.env.EMAIL_SERVICE && !process.env.EMAIL_HOST)) {
            return res.status(503).json({ message: 'Password reset email is not configured on the server' });
        }
        const user = await User.findOne({ email: email?.trim().toLowerCase() });

        if (!user) {
            console.info('Password reset requested for an email with no matching account.');
            return res.status(200).json({ success: true, message: 'If that email has an account, a reset link will be sent.' });
        }

        // Get reset token
        const resetToken = user.getResetPasswordToken();

        await user.save({ validateBeforeSave: false });

        // Create reset URL
        const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '');
        const resetUrl = `${frontendUrl}/passwordreset/${resetToken}`;

        const transporter = nodemailer.createTransport({
            ...(process.env.EMAIL_SERVICE ? { service: process.env.EMAIL_SERVICE } : {
                host: process.env.EMAIL_HOST,
                port: Number(process.env.EMAIL_PORT || 587),
                secure: process.env.EMAIL_SECURE === 'true'
            }),
            auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
        });
        try {
            const delivery = await transporter.sendMail({
                from: process.env.EMAIL_FROM,
                to: user.email,
                subject: 'Reset your Inventory Management System password',
                text: `A password reset was requested for your account. This link expires in 10 minutes: ${resetUrl}`,
                html: `<p>A password reset was requested for your account.</p><p><a href="${resetUrl}">Reset your password</a></p><p>This link expires in 10 minutes.</p>`
            });
            const recipientAccepted = (delivery.accepted || []).some(
                (address) => String(address).toLowerCase() === user.email.toLowerCase()
            );
            if (!recipientAccepted) {
                throw new Error('SMTP server did not accept the password reset recipient');
            }
        } catch (mailError) {
            console.error('Password reset email delivery failed:', mailError.message);
            user.resetPasswordToken = undefined;
            user.resetPasswordExpire = undefined;
            await user.save({ validateBeforeSave: false });
            throw mailError;
        }
        return res.status(200).json({ success: true, message: 'If that email has an account, a reset link will be sent.' });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Reset Password
// @route   PUT /api/auth/resetpassword/:resetToken
// @access  Public
const resetPassword = async (req, res) => {
    // Get hashed token
    const resetPasswordToken = crypto
        .createHash('sha256')
        .update(req.params.resetToken)
        .digest('hex');

    try {
        if (typeof req.body.password !== 'string' || req.body.password.length < 8) {
            return res.status(400).json({ message: 'Password must be at least 8 characters' });
        }
        const user = await User.findOne({
            resetPasswordToken,
            resetPasswordExpire: { $gt: Date.now() }
        });

        if (!user) {
            return res.status(400).json({ message: 'Invalid token' });
        }

        // Set new password
        user.password = req.body.password;
        user.resetPasswordToken = undefined;
        user.resetPasswordExpire = undefined;

        await user.save();

        res.status(201).json({
            success: true,
            data: 'Password updated success'
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { registerUser, loginUser, getUserProfile, forgotPassword, resetPassword };
