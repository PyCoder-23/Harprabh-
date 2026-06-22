import express from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Group from '../models/Group.js';
import Subject from '../models/Subject.js';
import ActivityLog from '../models/ActivityLog.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// @route   GET /api/users
// @desc    Get all users (enriched with group/subject names)
router.get('/', protect, authorize('admin', 'educator'), async (req, res) => {
  try {
    const users = await User.find().select('-passwordHash').lean();
    const groups = await Group.find().lean();
    const subjects = await Subject.find().lean();

    const groupMap = Object.fromEntries(groups.map(g => [g._id.toString(), g.name]));
    const subjectMap = Object.fromEntries(subjects.map(s => [s._id.toString(), s.name]));

    const enriched = users.map(u => {
      const obj = {
        id: u._id,
        username: u.username,
        role: u.role,
        must_reset_password: u.mustResetPassword,
        created_at: u.createdAt,
      };

      if (u.role === 'student') {
        obj.group_id = u.groupId || '';
        obj.group_name = u.groupId ? (groupMap[u.groupId.toString()] || 'Unassigned') : 'Unassigned';
      } else if (u.role === 'educator') {
        obj.group_ids = u.groupIds || [];
        obj.subject_ids = u.subjectIds || [];
        obj.group_names = (u.groupIds || []).map(gid => groupMap[gid.toString()] || 'Unknown');
        obj.subject_names = (u.subjectIds || []).map(sid => subjectMap[sid.toString()] || 'Unknown');
      }

      return obj;
    });

    res.json(enriched);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// @route   POST /api/users
// @desc    Create a new user (admin only)
router.post('/', protect, authorize('admin'), async (req, res) => {
  try {
    const { username, password, role, groupId, groupIds, subjectIds, forceReset } = req.body;

    // Validate password
    if (!password || password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    if (!/[a-zA-Z]/.test(password)) return res.status(400).json({ error: 'Password must contain at least one letter.' });
    if (!/[0-9]/.test(password)) return res.status(400).json({ error: 'Password must contain at least one number.' });
    if (!/[^a-zA-Z0-9]/.test(password)) return res.status(400).json({ error: 'Password must contain at least one symbol.' });

    // Check username uniqueness
    const existing = await User.findOne({ username: username.toLowerCase() });
    if (existing) return res.status(400).json({ error: 'Username is already taken.' });

    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(password, salt);

    const newUser = await User.create({
      username: username.toLowerCase(),
      passwordHash: hash,
      role,
      mustResetPassword: forceReset || false,
      groupId: role === 'student' ? groupId : undefined,
      groupIds: role === 'educator' ? groupIds : [],
      subjectIds: role === 'educator' ? subjectIds : [],
    });

    await ActivityLog.create({ userId: req.user._id, action: 'USER_CREATED', details: `Created ${role} user "${username}".` });

    res.status(201).json({ id: newUser._id });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// @route   PUT /api/users/:id
// @desc    Update a user (admin only)
router.put('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const { username, password, groupId, groupIds, subjectIds, forceReset } = req.body;

    // Username change
    if (username && username.toLowerCase() !== user.username) {
      const conflict = await User.findOne({ username: username.toLowerCase() });
      if (conflict) return res.status(400).json({ error: 'Username is already taken.' });
      user.username = username.toLowerCase();
    }

    // Password change
    if (password) {
      if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' });
      if (!/[a-zA-Z]/.test(password)) return res.status(400).json({ error: 'Password must contain at least one letter.' });
      if (!/[0-9]/.test(password)) return res.status(400).json({ error: 'Password must contain at least one number.' });
      if (!/[^a-zA-Z0-9]/.test(password)) return res.status(400).json({ error: 'Password must contain at least one symbol.' });
      const salt = await bcrypt.genSalt(10);
      user.passwordHash = await bcrypt.hash(password, salt);
    }

    if (forceReset !== undefined) user.mustResetPassword = forceReset;
    if (user.role === 'student' && groupId !== undefined) user.groupId = groupId;
    if (user.role === 'educator') {
      if (groupIds) user.groupIds = groupIds;
      if (subjectIds) user.subjectIds = subjectIds;
    }

    await user.save();
    await ActivityLog.create({ userId: req.user._id, action: 'USER_UPDATED', details: `Updated attributes of user "${user.username}".` });

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// @route   DELETE /api/users/:id
// @desc    Delete a user (admin only)
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    await User.findByIdAndDelete(req.params.id);
    await ActivityLog.create({ userId: req.user._id, action: 'USER_DELETED', details: `Deleted user account "${user.username}".` });

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// @route   PUT /api/users/:id/force-reset
// @desc    Force password reset on next login
router.put('/:id/force-reset', protect, authorize('admin'), async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { mustResetPassword: true });
    if (!user) return res.status(404).json({ error: 'User not found.' });

    await ActivityLog.create({ userId: req.user._id, action: 'USER_UPDATED', details: `Forced password reset for user "${user.username}".` });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
