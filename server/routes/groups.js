import express from 'express';
import Group from '../models/Group.js';
import User from '../models/User.js';
import Test from '../models/Test.js';
import ActivityLog from '../models/ActivityLog.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// @route   GET /api/groups
router.get('/', protect, async (req, res) => {
  try {
    const groups = await Group.find().lean();
    res.json(groups.map(g => ({ id: g._id, name: g.name, created_at: g.createdAt })));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// @route   POST /api/groups
router.post('/', protect, authorize('admin'), async (req, res) => {
  try {
    const { name } = req.body;
    const existing = await Group.findOne({ name: { $regex: new RegExp(`^${name}$`, 'i') } });
    if (existing) return res.status(400).json({ error: 'Group name must be unique.' });

    const group = await Group.create({ name });
    await ActivityLog.create({ userId: req.user._id, action: 'GROUP_CREATED', details: `Created learning group "${name}".` });

    res.status(201).json({ id: group._id, name: group.name, created_at: group.createdAt });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// @route   PUT /api/groups/:id
router.put('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const { name } = req.body;
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ error: 'Group not found.' });

    const conflict = await Group.findOne({ _id: { $ne: req.params.id }, name: { $regex: new RegExp(`^${name}$`, 'i') } });
    if (conflict) return res.status(400).json({ error: 'Group name must be unique.' });

    const oldName = group.name;
    group.name = name;
    await group.save();

    await ActivityLog.create({ userId: req.user._id, action: 'GROUP_UPDATED', details: `Renamed group "${oldName}" to "${name}".` });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// @route   DELETE /api/groups/:id
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ error: 'Group not found.' });

    // Unassign students from this group
    await User.updateMany({ groupId: group._id }, { groupId: null });
    // Remove group from educators
    await User.updateMany({ groupIds: group._id }, { $pull: { groupIds: group._id } });
    // Remove group from tests
    await Test.updateMany({ groupIds: group._id }, { $pull: { groupIds: group._id } });

    await Group.findByIdAndDelete(req.params.id);
    await ActivityLog.create({ userId: req.user._id, action: 'GROUP_DELETED', details: `Deleted group "${group.name}". Associated students unassigned.` });

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
