import express from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Group from '../models/Group.js';
import Otp from '../models/Otp.js';
import ActivityLog from '../models/ActivityLog.js';
import { generateToken } from '../middleware/auth.js';
import { sendOtpEmail } from '../utils/mailer.js';

const router = express.Router();

// Map class label to group name
const classToGroup = {
  'II': 'G1', 'III': 'G1',
  'IV': 'G2', 'V': 'G2',
  'VI': 'G3', 'VII': 'G3',
};

// @route   POST /api/register/request-otp
// @desc    Validate registration details, send OTP to email
router.post('/request-otp', async (req, res) => {
  try {
    const { email, name, password, classLabel } = req.body;

    // --- Validation ---
    if (!email || !name || !password || !classLabel) {
      return res.status(400).json({ error: 'All fields are required.' });
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (name.trim().length < 2) {
      return res.status(400).json({ error: 'Please enter your full name.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }
    if (!classToGroup[classLabel]) {
      return res.status(400).json({ error: 'Invalid class selected.' });
    }

    // --- Check if already registered ---
    const existing = await User.findOne({ username: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists. Please log in.' });
    }

    // --- Generate and hash OTP ---
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpHash = await bcrypt.hash(otp, 10);
    const passwordHash = await bcrypt.hash(password, 10);

    // --- Upsert OTP document (replaces any existing pending OTP for this email) ---
    await Otp.findOneAndUpdate(
      { email: email.toLowerCase() },
      {
        email: email.toLowerCase(),
        otpHash,
        pendingData: {
          name: name.trim(),
          passwordHash,
          classGroup: classToGroup[classLabel],
        },
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
      { upsert: true, new: true }
    );

    // --- Send OTP email ---
    await sendOtpEmail(email, otp);

    console.log(`[REGISTER] OTP sent to ${email} (class: ${classLabel} → ${classToGroup[classLabel]})`);
    res.json({ success: true, message: 'OTP sent to your email.' });
  } catch (err) {
    console.error('[REGISTER] request-otp error:', err);
    res.status(500).json({ error: 'Failed to send OTP. Please try again.' });
  }
});

// @route   POST /api/register/verify-otp
// @desc    Verify OTP, create student account, return JWT
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ error: 'Email and OTP are required.' });
    }

    // --- Find OTP document ---
    const otpDoc = await Otp.findOne({ email: email.toLowerCase() });
    if (!otpDoc) {
      return res.status(400).json({ error: 'OTP expired or not found. Please request a new one.' });
    }

    // --- Verify OTP ---
    const isMatch = await bcrypt.compare(otp, otpDoc.otpHash);
    if (!isMatch) {
      return res.status(400).json({ error: 'Incorrect OTP. Please try again.' });
    }

    const { name, passwordHash, classGroup } = otpDoc.pendingData;

    // --- Resolve group from DB ---
    const group = await Group.findOne({ name: classGroup });
    const groupId = group ? group._id : null;
    if (!group) {
      console.warn(`[REGISTER] Group "${classGroup}" not found in DB — user will be unassigned.`);
    }

    // --- Create user ---
    const user = await User.create({
      username: email.toLowerCase(),
      name,
      passwordHash,
      role: 'student',
      groupId,
    });

    // --- Clean up OTP ---
    await Otp.deleteOne({ email: email.toLowerCase() });

    // --- Log activity ---
    await ActivityLog.create({
      userId: user._id,
      action: 'REGISTER',
      details: `New student "${user.username}" registered via email OTP.`,
    });

    // --- Build response (same shape as /api/auth/login) ---
    const userObj = {
      id: user._id,
      username: user.username,
      name: user.name,
      role: 'student',
      group_id: groupId,
      group_name: group ? group.name : 'Unassigned',
      must_reset_password: false,
    };

    console.log(`[REGISTER] New student created: ${user.username} → group: ${classGroup}`);
    res.status(201).json({
      token: generateToken(user._id),
      user: userObj,
    });
  } catch (err) {
    console.error('[REGISTER] verify-otp error:', err);
    if (err.code === 11000) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

export default router;
