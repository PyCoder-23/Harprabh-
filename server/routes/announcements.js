import express from 'express';
import Announcement from '../models/Announcement.js';
import ActivityLog from '../models/ActivityLog.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// @route   GET /api/announcements
// @desc    Get announcements based on role/group
router.get('/', protect, async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'student') {
      if (req.user.groupId) {
        query.targetGroupId = { $in: ['ALL', req.user.groupId.toString()] };
      } else {
        query.targetGroupId = 'ALL';
      }
    }

    const announcements = await Announcement.find(query).sort({ createdAt: -1 }).lean();
    res.json(announcements.map(a => ({
      id: a._id,
      title: a.title,
      content: a.content,
      creator_id: a.creatorId,
      target_group_id: a.targetGroupId,
      created_at: a.createdAt,
    })));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// @route   POST /api/announcements
// @desc    Create announcement (educator/admin)
router.post('/', protect, authorize('educator', 'admin'), async (req, res) => {
  try {
    const { title, content, target_group_id } = req.body;

    const announcement = await Announcement.create({
      title,
      content,
      creatorId: req.user._id,
      targetGroupId: target_group_id || 'ALL',
    });

    await ActivityLog.create({
      userId: req.user._id,
      action: 'ANNOUNCEMENT_CREATED',
      details: `Created announcement "${title}".`,
    });

    res.status(201).json({
      id: announcement._id,
      title: announcement.title,
      content: announcement.content,
      creator_id: announcement.creatorId,
      target_group_id: announcement.targetGroupId,
      created_at: announcement.createdAt,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
