import express from 'express';
import Resource from '../models/Resource.js';
import ActivityLog from '../models/ActivityLog.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// @route   GET /api/resources
router.get('/', protect, async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'student') {
      if (req.user.groupId) {
        query.groupId = req.user.groupId;
      }
    } else if (req.user.role === 'educator') {
      query.uploaderId = req.user._id;
    }

    const resources = await Resource.find(query).sort({ createdAt: -1 }).lean();
    res.json(resources.map(r => ({
      id: r._id,
      title: r.title,
      description: r.description,
      file_name: r.fileName,
      file_size: r.fileSize,
      subject_id: r.subjectId,
      group_id: r.groupId,
      uploader_id: r.uploaderId,
      created_at: r.createdAt,
    })));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// @route   POST /api/resources
router.post('/', protect, authorize('educator', 'admin'), async (req, res) => {
  try {
    const { title, description, file_name, file_size, subject_id, group_id } = req.body;

    const resource = await Resource.create({
      title,
      description: description || '',
      fileName: file_name || '',
      fileSize: file_size || '',
      subjectId: subject_id,
      groupId: group_id,
      uploaderId: req.user._id,
    });

    await ActivityLog.create({
      userId: req.user._id,
      action: 'RESOURCE_UPLOADED',
      details: `Uploaded learning material "${title}".`,
    });

    res.status(201).json({
      id: resource._id,
      title: resource.title,
      description: resource.description,
      file_name: resource.fileName,
      file_size: resource.fileSize,
      subject_id: resource.subjectId,
      group_id: resource.groupId,
      uploader_id: resource.uploaderId,
      created_at: resource.createdAt,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
