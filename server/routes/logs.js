import express from 'express';
import ActivityLog from '../models/ActivityLog.js';
import User from '../models/User.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// @route   GET /api/logs
router.get('/', protect, authorize('admin'), async (req, res) => {
  try {
    const logs = await ActivityLog.find().sort({ createdAt: -1 }).lean();
    const users = await User.find().lean();
    const userMap = Object.fromEntries(users.map(u => [u._id.toString(), u.username]));

    res.json(logs.map(l => ({
      id: l._id,
      user_id: l.userId,
      username: userMap[l.userId.toString()] || 'System',
      action: l.action,
      details: l.details,
      timestamp: l.createdAt,
    })));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
