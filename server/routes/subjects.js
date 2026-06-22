import express from 'express';
import Subject from '../models/Subject.js';
import User from '../models/User.js';
import ActivityLog from '../models/ActivityLog.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// @route   GET /api/subjects
router.get('/', protect, async (req, res) => {
  try {
    const subjects = await Subject.find().lean();
    res.json(subjects.map(s => ({ id: s._id, name: s.name, created_at: s.createdAt })));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// @route   POST /api/subjects
router.post('/', protect, authorize('admin'), async (req, res) => {
  try {
    const { name } = req.body;
    const existing = await Subject.findOne({ name: { $regex: new RegExp(`^${name}$`, 'i') } });
    if (existing) return res.status(400).json({ error: 'Subject name must be unique.' });

    const subject = await Subject.create({ name });
    await ActivityLog.create({ userId: req.user._id, action: 'SUBJECT_CREATED', details: `Created subject domain "${name}".` });

    res.status(201).json({ id: subject._id, name: subject.name, created_at: subject.createdAt });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// @route   PUT /api/subjects/:id
router.put('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const { name } = req.body;
    const subject = await Subject.findById(req.params.id);
    if (!subject) return res.status(404).json({ error: 'Subject not found.' });

    const conflict = await Subject.findOne({ _id: { $ne: req.params.id }, name: { $regex: new RegExp(`^${name}$`, 'i') } });
    if (conflict) return res.status(400).json({ error: 'Subject name must be unique.' });

    const oldName = subject.name;
    subject.name = name;
    await subject.save();

    await ActivityLog.create({ userId: req.user._id, action: 'SUBJECT_UPDATED', details: `Renamed subject "${oldName}" to "${name}".` });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// @route   DELETE /api/subjects/:id
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const subject = await Subject.findById(req.params.id);
    if (!subject) return res.status(404).json({ error: 'Subject not found.' });

    // Remove subject from educators
    await User.updateMany({ subjectIds: subject._id }, { $pull: { subjectIds: subject._id } });

    await Subject.findByIdAndDelete(req.params.id);
    await ActivityLog.create({ userId: req.user._id, action: 'SUBJECT_DELETED', details: `Deleted subject "${subject.name}".` });

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
