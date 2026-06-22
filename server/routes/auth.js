import express from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Group from '../models/Group.js';
import Subject from '../models/Subject.js';
import ActivityLog from '../models/ActivityLog.js';
import { protect, generateToken } from '../middleware/auth.js';

const router = express.Router();

// @route   POST /api/auth/login
// @desc    Authenticate user & return JWT
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required.' });
    }

    const user = await User.findOne({ username: username.toLowerCase() });
    if (!user) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    // Build enriched response
    const userObj = {
      id: user._id,
      username: user.username,
      role: user.role,
      must_reset_password: user.mustResetPassword,
    };

    if (user.role === 'student') {
      userObj.group_id = user.groupId;
      if (user.groupId) {
        const group = await Group.findById(user.groupId);
        userObj.group_name = group ? group.name : 'Unassigned';
      }
    } else if (user.role === 'educator') {
      userObj.group_ids = user.groupIds;
      userObj.subject_ids = user.subjectIds;
    }

    // Log activity
    await ActivityLog.create({ userId: user._id, action: 'LOGIN', details: `User "${user.username}" successfully signed in.` });

    res.json({
      token: generateToken(user._id),
      user: userObj,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// @route   GET /api/auth/me
// @desc    Get current logged-in user
router.get('/me', protect, async (req, res) => {
  try {
    const user = req.user;
    const userObj = {
      id: user._id,
      username: user.username,
      role: user.role,
      must_reset_password: user.mustResetPassword,
    };

    if (user.role === 'student') {
      userObj.group_id = user.groupId;
      if (user.groupId) {
        const group = await Group.findById(user.groupId);
        userObj.group_name = group ? group.name : 'Unassigned';
      }
    } else if (user.role === 'educator') {
      userObj.group_ids = user.groupIds;
      userObj.subject_ids = user.subjectIds;
      const groups = await Group.find({ _id: { $in: user.groupIds } });
      const subjects = await Subject.find({ _id: { $in: user.subjectIds } });
      userObj.group_names = groups.map(g => g.name);
      userObj.subject_names = subjects.map(s => s.name);
    }

    res.json(userObj);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// @route   PUT /api/auth/reset-password
// @desc    Change own password
router.put('/reset-password', protect, async (req, res) => {
  try {
    const { newPassword } = req.body;
    if (!newPassword || newPassword.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    }
    if (!/[a-zA-Z]/.test(newPassword)) return res.status(400).json({ error: 'Password must contain at least one letter.' });
    if (!/[0-9]/.test(newPassword)) return res.status(400).json({ error: 'Password must contain at least one number.' });
    if (!/[^a-zA-Z0-9]/.test(newPassword)) return res.status(400).json({ error: 'Password must contain at least one symbol.' });

    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(newPassword, salt);

    await User.findByIdAndUpdate(req.user._id, { passwordHash: hash, mustResetPassword: false });
    await ActivityLog.create({ userId: req.user._id, action: 'PASSWORD_RESET', details: 'User successfully changed account password.' });

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
