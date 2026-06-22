import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema({
  testId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Test',
    required: true,
    index: true,
  },
  questionText: {
    type: String,
    default: '',
  },
  questionImage: {
    type: String,
    default: '',
  },
  optionA: { type: String, default: '' },
  optionAImage: { type: String, default: '' },
  optionB: { type: String, default: '' },
  optionBImage: { type: String, default: '' },
  optionC: { type: String, default: '' },
  optionCImage: { type: String, default: '' },
  optionD: { type: String, default: '' },
  optionDImage: { type: String, default: '' },
  correctOption: {
    type: String,
    enum: ['A', 'B', 'C', 'D'],
    required: true,
  },
  marks: {
    type: Number,
    default: 1,
  },
}, {
  timestamps: true,
});

export default mongoose.model('Question', questionSchema);
