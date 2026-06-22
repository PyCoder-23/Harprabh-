import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
  },
  // Display name (set during self-registration)
  name: {
    type: String,
    trim: true,
    default: null,
  },
  passwordHash: {
    type: String,
    required: true,
  },
  role: {
    type: String,
    enum: ['admin', 'educator', 'student'],
    required: true,
  },
  mustResetPassword: {
    type: Boolean,
    default: false,
  },
  // Student-specific: the group they belong to
  groupId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Group',
    default: null,
  },
  // Educator-specific: groups they teach
  groupIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Group',
  }],
  // Educator-specific: subjects they teach
  subjectIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
  }],
}, {
  timestamps: true,
});

export default mongoose.model('User', userSchema);
