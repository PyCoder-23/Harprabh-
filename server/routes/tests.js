import express from 'express';
import Test from '../models/Test.js';
import Question from '../models/Question.js';
import Submission from '../models/Submission.js';
import Subject from '../models/Subject.js';
import Group from '../models/Group.js';
import ActivityLog from '../models/ActivityLog.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Helper: enrich tests with subject_name, group_ids, group_names
const enrichTests = async (tests) => {
  const subjects = await Subject.find().lean();
  const groups = await Group.find().lean();
  const subjectMap = Object.fromEntries(subjects.map(s => [s._id.toString(), s.name]));
  const groupMap = Object.fromEntries(groups.map(g => [g._id.toString(), g.name]));

  return tests.map(t => ({
    id: t._id,
    title: t.title,
    description: t.description,
    pdfUrl: t.pdfUrl,
    creator_id: t.creatorId,
    subject_id: t.subjectId,
    subject_name: subjectMap[t.subjectId?.toString()] || 'Unknown',
    duration_minutes: t.durationMinutes,
    deadline: t.deadline,
    status: t.status,
    instructions: t.instructions,
    group_ids: t.groupIds || [],
    group_names: (t.groupIds || []).map(gid => groupMap[gid.toString()] || 'Unknown'),
    created_at: t.createdAt,
  }));
};

// @route   GET /api/tests
// @desc    Get tests (filtered by role)
router.get('/', protect, async (req, res) => {
  try {
    let query = {};

    // Educators only see their own tests
    if (req.user.role === 'educator') {
      query.creatorId = req.user._id;
    }
    // Students only see published tests for their group
    else if (req.user.role === 'student') {
      query.status = 'published';
      if (req.user.groupId) {
        query.groupIds = req.user.groupId;
      }
    }
    // Admins see all

    const tests = await Test.find(query).lean();
    const enriched = await enrichTests(tests);
    res.json(enriched);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// @route   GET /api/tests/:id/stats
// @desc    Get max and min scores for a test
router.get('/:id/stats', protect, async (req, res) => {
  try {
    const submissions = await Submission.find({ testId: req.params.id }).lean();
    if (submissions.length === 0) {
      return res.json({ max: 0, min: 0, count: 0, avg: 0 });
    }
    const scores = submissions.map(s => s.score);
    const max = Math.max(...scores);
    const min = Math.min(...scores);
    const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
    res.json({ max, min, count: scores.length, avg: avg.toFixed(2) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// @route   GET /api/tests/:id
// @desc    Get a single test with its questions
router.get('/:id', protect, async (req, res) => {
  try {
    const test = await Test.findById(req.params.id).lean();
    if (!test) return res.status(404).json({ error: 'Test not found.' });

    const questions = await Question.find({ testId: test._id }).lean();
    const subjects = await Subject.find().lean();
    const subjectMap = Object.fromEntries(subjects.map(s => [s._id.toString(), s.name]));

    const enrichedQuestions = questions.map(q => ({
      id: q._id,
      test_id: q.testId,
      question_text: q.questionText,
      question_image: q.questionImage,
      option_a: q.optionA,
      option_a_image: q.optionAImage,
      option_b: q.optionB,
      option_b_image: q.optionBImage,
      option_c: q.optionC,
      option_c_image: q.optionCImage,
      option_d: q.optionD,
      option_d_image: q.optionDImage,
      correct_option: q.correctOption,
      marks: q.marks,
      created_at: q.createdAt,
    }));

    res.json({
      id: test._id,
      title: test.title,
      description: test.description,
      pdfUrl: test.pdfUrl,
      creator_id: test.creatorId,
      subject_id: test.subjectId,
      subject_name: subjectMap[test.subjectId?.toString()] || 'Unknown',
      duration_minutes: test.durationMinutes,
      deadline: test.deadline,
      status: test.status,
      instructions: test.instructions,
      group_ids: test.groupIds || [],
      created_at: test.createdAt,
      questions: enrichedQuestions,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// @route   POST /api/tests
// @desc    Create a new test with questions
router.post('/', protect, authorize('educator', 'admin'), async (req, res) => {
  try {
    const { title, description, pdfUrl, subjectId, duration_minutes, deadline, status, instructions, groupIds, questions } = req.body;

    const test = await Test.create({
      title,
      description,
      pdfUrl,
      creatorId: req.user._id,
      subjectId,
      durationMinutes: duration_minutes || 60,
      deadline: deadline ? new Date(deadline) : new Date(Date.now() + 86400000),
      status: status || 'draft',
      instructions: instructions || 'Answer all questions.',
      groupIds: groupIds || [],
    });

    // Create questions
    if (questions && questions.length > 0) {
      const questionDocs = questions.map(q => ({
        testId: test._id,
        questionText: q.question_text || '',
        questionImage: q.question_image || '',
        optionA: q.option_a || '',
        optionAImage: q.option_a_image || '',
        optionB: q.option_b || '',
        optionBImage: q.option_b_image || '',
        optionC: q.option_c || '',
        optionCImage: q.option_c_image || '',
        optionD: q.option_d || '',
        optionDImage: q.option_d_image || '',
        correctOption: q.correct_option || 'A',
        marks: q.marks || 1,
      }));
      await Question.insertMany(questionDocs);
    }

    await ActivityLog.create({ userId: req.user._id, action: 'TEST_CREATED', details: `Created a new test titled "${title}" (${status}).` });
    res.status(201).json({ id: test._id });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// @route   PUT /api/tests/:id
// @desc    Update a test and its questions
router.put('/:id', protect, authorize('educator', 'admin'), async (req, res) => {
  try {
    const test = await Test.findById(req.params.id);
    if (!test) return res.status(404).json({ error: 'Test not found.' });

    const { title, description, pdfUrl, subjectId, duration_minutes, deadline, status, instructions, groupIds, questions } = req.body;

    test.title = title || test.title;
    test.description = description !== undefined ? description : test.description;
    test.pdfUrl = pdfUrl !== undefined ? pdfUrl : test.pdfUrl;
    test.subjectId = subjectId || test.subjectId;
    test.durationMinutes = duration_minutes || test.durationMinutes;
    test.deadline = deadline ? new Date(deadline) : test.deadline;
    test.status = status || test.status;
    test.instructions = instructions !== undefined ? instructions : test.instructions;
    if (groupIds) test.groupIds = groupIds;

    await test.save();

    // Replace questions
    if (questions) {
      await Question.deleteMany({ testId: test._id });
      if (questions.length > 0) {
        const questionDocs = questions.map(q => ({
          testId: test._id,
          questionText: q.question_text || '',
          questionImage: q.question_image || '',
          optionA: q.option_a || '',
          optionAImage: q.option_a_image || '',
          optionB: q.option_b || '',
          optionBImage: q.option_b_image || '',
          optionC: q.option_c || '',
          optionCImage: q.option_c_image || '',
          optionD: q.option_d || '',
          optionDImage: q.option_d_image || '',
          correctOption: q.correct_option || 'A',
          marks: q.marks || 1,
        }));
        await Question.insertMany(questionDocs);
      }
    }

    await ActivityLog.create({ userId: req.user._id, action: 'TEST_UPDATED', details: `Updated test settings and questions for "${test.title}".` });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// @route   DELETE /api/tests/:id
// @desc    Delete a test, its questions, and submissions
router.delete('/:id', protect, authorize('educator', 'admin'), async (req, res) => {
  try {
    const test = await Test.findById(req.params.id);
    if (!test) return res.status(404).json({ error: 'Test not found.' });

    await Question.deleteMany({ testId: test._id });
    await Submission.deleteMany({ testId: test._id });
    await Test.findByIdAndDelete(req.params.id);

    await ActivityLog.create({ userId: req.user._id, action: 'TEST_DELETED', details: `Deleted test titled "${test.title}".` });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
