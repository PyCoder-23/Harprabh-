import mongoose from 'mongoose';

const announcementSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
  },
  content: {
    type: String,
    required: true,
  },
  creatorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  targetGroupId: {
    type: String, // 'ALL' or an ObjectId string
    required: true,
  },
}, {
  timestamps: true,
});

export default mongoose.model('Announcement', announcementSchema);
