import mongoose from 'mongoose';

const recordingSchema = new mongoose.Schema({
  submissionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Submission',
    default: null,
  },
  testId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Test',
    required: true,
  },
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  status: {
    type: String,
    enum: ['UPLOADING', 'PROCESSING', 'COMPLETED', 'FAILED'],
    default: 'UPLOADING',
  },
  webcamUrl: {
    type: String,
    default: null,
  },
  screenUrl: {
    type: String,
    default: null,
  },
  webcamSegments: {
    type: [String],
    default: [],
  },
  screenSegments: {
    type: [String],
    default: [],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// CRITICAL: This unique index prevents the upsert race condition where two
// simultaneous segment uploads both fail to find an existing doc and both
// create a new one. With this index, one upsert wins and the other retries.
recordingSchema.index({ studentId: 1, testId: 1 }, { unique: true });

export default mongoose.model('Recording', recordingSchema);
