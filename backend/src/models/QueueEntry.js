import mongoose from 'mongoose';

const queueEntrySchema = new mongoose.Schema(
  {
    token: {
      type: String,
      required: true,
      unique: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    symptoms: {
      type: [String],
      required: true,
    },
    severity: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
    },
    notes: {
      type: String,
      default: null,
    },
    urgencyScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    priorityLevel: {
      type: String,
      required: true,
    },
    recommendation: {
      type: String,
      required: true,
    },
    detectedSymptoms: {
      type: [String],
      required: true,
    },
    aiSummary: {
      type: String,
      default: null,
    },
    prescription: {
      type: String,
      default: null,
    },
    simplifiedInstructions: {
      type: String,
      default: null,
    },
    followUpRequired: {
      type: Boolean,
      default: false,
    },
    followUpDate: {
      type: String,
      default: null,
    },
    followUpNotes: {
      type: String,
      default: null,
    },
    status: {
      type: String,
      enum: ['waiting', 'called', 'completed', 'cancelled'],
      default: 'waiting',
    },
  },
  { timestamps: true }
);

queueEntrySchema.index({ status: 1, urgencyScore: -1, createdAt: 1 });
queueEntrySchema.index({ user: 1, status: 1 });

export default mongoose.model('QueueEntry', queueEntrySchema);
