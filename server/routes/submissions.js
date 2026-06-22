import express from 'express';
import Submission from '../models/Submission.js';
import Question from '../models/Question.js';
import User from '../models/User.js';
import ActivityLog from '../models/ActivityLog.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// @route   GET /api/submissions
// @desc    Get submissions (students see their own, educators/admins see all)
router.get('/', protect, async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'student') {
      query.studentId = req.user._id;
    }

    const submissions = await Submission.find(query).lean();
    res.json(submissions.map(s => ({
      id: s._id,
      test_id: s.testId,
      student_id: s.studentId,
      started_at: s.startedAt,
      submitted_at: s.submittedAt,
      is_auto_submitted: s.isAutoSubmitted,
      score: s.score,
      percentage: s.percentage,
      answers_json: s.answersJson,
      timings_json: s.timingsJson,
    })));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// @route   POST /api/submissions
// @desc    Submit a test attempt (student)
router.post('/', protect, async (req, res) => {
  try {
    const { testId, answers, startedAt, isAutoSubmitted, timings } = req.body;

    // Calculate score server-side
    const questions = await Question.find({ testId }).lean();
    let score = 0;
    let totalMarks = 0;

    questions.forEach(q => {
      const givenAns = answers[q._id.toString()];
      const marks = q.marks || 1;
      totalMarks += marks;
      if (givenAns && givenAns.toUpperCase() === q.correctOption.toUpperCase()) {
        score += marks;
      }
    });

    const percentage = totalMarks > 0 ? Number(((score / totalMarks) * 100).toFixed(2)) : 0;

    const submission = await Submission.create({
      testId,
      studentId: req.user._id,
      startedAt: new Date(startedAt),
      isAutoSubmitted: isAutoSubmitted || false,
      score,
      percentage,
      answersJson: JSON.stringify(answers),
      timingsJson: JSON.stringify(timings || {}),
    });

    await ActivityLog.create({
      userId: req.user._id,
      action: 'TEST_SUBMITTED',
      details: `Student "${req.user.username}" completed test, scored ${score}/${totalMarks} (${percentage}%).`,
    });

    res.status(201).json({
      id: submission._id,
      test_id: submission.testId,
      student_id: submission.studentId,
      started_at: submission.startedAt,
      submitted_at: submission.submittedAt,
      is_auto_submitted: submission.isAutoSubmitted,
      score: submission.score,
      percentage: submission.percentage,
      answers_json: submission.answersJson,
      timings_json: submission.timingsJson,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
