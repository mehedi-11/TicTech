import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import {
  createUser,
  findUserByEmail,
  findUserByEmailOrPhone,
  findUserByPhone,
  findUserWithPasswordById,
  markUserPhoneVerified,
  updateUserPassword,
  updateUserProfile,
} from '../models/user.model.js';
import {
  createOtpCode,
  findValidOtpCode,
  markOtpCodeUsed,
} from '../models/otp.model.js';
import { sendOtpSms } from '../services/sms.service.js';

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax',
  secure: env.nodeEnv === 'production',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

const signAuthToken = (user) =>
  jwt.sign({ id: user.id, role: user.role }, env.jwt.secret, {
    expiresIn: env.jwt.expiresIn,
  });

const generateSixDigitOtp = () => String(crypto.randomInt(100000, 1000000));

const getOtpExpiryDate = (minutes = 10) =>
  new Date(Date.now() + minutes * 60 * 1000);

export const register = async (req, res, next) => {
  try {
    const { name, email, phone, password } = req.body;

    const existingEmail = await findUserByEmail(email);
    if (existingEmail) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists',
      });
    }

    const existingPhone = await findUserByPhone(phone);
    if (existingPhone) {
      return res.status(409).json({
        success: false,
        message: 'An account with this phone number already exists',
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await createUser({
      name,
      email,
      phone,
      passwordHash,
      role: 'customer',
    });

    const token = signAuthToken(user);
    res.cookie('token', token, COOKIE_OPTIONS);

    return res.status(201).json({
      success: true,
      message: 'Registration successful',
      token,
      user,
    });
  } catch (error) {
    return next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const rawIdentifier = req.body.identifier || req.body.email || req.body.phone;
    const identifier = rawIdentifier.includes('@')
      ? rawIdentifier.toLowerCase()
      : rawIdentifier;

    const userRecord = await findUserByEmailOrPhone(identifier);
    if (!userRecord || !userRecord.is_active) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    const isMatch = await bcrypt.compare(req.body.password, userRecord.password_hash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    const { password_hash: _removed, ...safeUser } = userRecord;
    const token = signAuthToken(safeUser);
    res.cookie('token', token, COOKIE_OPTIONS);

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: safeUser,
    });
  } catch (error) {
    return next(error);
  }
};

export const logout = (req, res) => {
  res.clearCookie('token', {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.nodeEnv === 'production',
  });

  return res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
};

export const getCurrentUser = (req, res) =>
  res.status(200).json({
    success: true,
    user: req.user,
  });

export const updateProfile = async (req, res, next) => {
  try {
    const { name, phone } = req.body;

    if (phone && phone !== req.user.phone) {
      const existingPhone = await findUserByPhone(phone);
      if (existingPhone && existingPhone.id !== req.user.id) {
        return res.status(409).json({
          success: false,
          message: 'Phone number is already in use by another account',
        });
      }
    }

    const updatedUser = await updateUserProfile(req.user.id, { name, phone });

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: updatedUser,
    });
  } catch (error) {
    return next(error);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const userRecord = await findUserWithPasswordById(req.user.id);
    if (!userRecord) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const isMatch = await bcrypt.compare(currentPassword, userRecord.password_hash);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect',
      });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await updateUserPassword(req.user.id, newHash);

    return res.status(200).json({
      success: true,
      message: 'Password changed successfully',
    });
  } catch (error) {
    return next(error);
  }
};

export const forgotPassword = async (req, res, next) => {
  try {
    const raw = req.body.identifier;
    const identifier = raw.includes('@') ? raw.toLowerCase() : raw;
    const userRecord = await findUserByEmailOrPhone(identifier);

    if (userRecord && userRecord.phone) {
      const otp = generateSixDigitOtp();
      await createOtpCode({
        phone: userRecord.phone,
        code: otp,
        purpose: 'password_reset',
        expiresAt: getOtpExpiryDate(10),
      });
      await sendOtpSms({
        phone: userRecord.phone,
        code: otp,
        purpose: 'password_reset',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'If an account matches that email/phone, a password reset OTP has been sent.',
    });
  } catch (error) {
    return next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const { phone, otp, newPassword } = req.body;

    const otpRecord = await findValidOtpCode({
      phone,
      code: otp,
      purpose: 'password_reset',
    });

    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired OTP',
      });
    }

    const userRecord = await findUserByPhone(phone);
    if (!userRecord) {
      return res.status(404).json({
        success: false,
        message: 'Account not found',
      });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await updateUserPassword(userRecord.id, newHash);
    await markOtpCodeUsed(otpRecord.id);

    return res.status(200).json({
      success: true,
      message: 'Password reset successful',
    });
  } catch (error) {
    return next(error);
  }
};

export const sendOtp = async (req, res, next) => {
  try {
    const { phone, purpose } = req.body;
    const otp = generateSixDigitOtp();

    await createOtpCode({
      phone,
      code: otp,
      purpose,
      expiresAt: getOtpExpiryDate(5),
    });

    await sendOtpSms({ phone, code: otp, purpose });

    return res.status(200).json({
      success: true,
      message: 'OTP sent to phone (check server console in mock mode)',
      phone,
      purpose,
    });
  } catch (error) {
    return next(error);
  }
};

export const verifyOtp = async (req, res, next) => {
  try {
    const { phone, otp, purpose } = req.body;

    const otpRecord = await findValidOtpCode({ phone, code: otp, purpose });
    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired OTP',
      });
    }

    await markOtpCodeUsed(otpRecord.id);

    if (purpose === 'phone_verification') {
      await markUserPhoneVerified(phone);
    }

    return res.status(200).json({
      success: true,
      message: 'OTP verified successfully',
      phone,
      purpose,
    });
  } catch (error) {
    return next(error);
  }
};
