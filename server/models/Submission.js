import mongoose from 'mongoose';

const submissionSchema = new mongoose.Schema({
  testId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Test',
    required: true,
    index: true,
  },
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  startedAt: {
    type: Date,
    required: true,
  },
  submittedAt: {
    type: Date,
    default: Date.now,
  },
  isAutoSubmitted: {
    type: Boolean,
    default: false,
  },
  score: {
    type: Number,
    required: true,
  },
  percentage: {
    type: Number,
    required: true,
  },
  answersJson: {
    type: String,
    required: true,
  },
  timingsJson: {
    type: String,
    default: '{}',
  },
}, {
  timestamps: true,
});

export default mongoose.model('Submission', submissionSchema);
