import QueueEntry from '../models/QueueEntry.js';

// Statuses that occupy a live spot in the priority queue.
export const ACTIVE_STATUSES = ['waiting', 'called'];

// Numeric weight so priority (not just raw score) drives ordering deterministically.
export const PRIORITY_WEIGHT = {
  CRITICAL: 4,
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

// Canonical mapping so the assigned priority level always matches the urgency score.
export function priorityFromScore(score) {
  if (score >= 80) return 'CRITICAL';
  if (score >= 60) return 'HIGH';
  if (score >= 40) return 'MEDIUM';
  return 'LOW';
}

export function priorityWeight(level) {
  return PRIORITY_WEIGHT[String(level).toUpperCase()] || 1;
}

export function formatWaitMinutes(position, score) {
  const base = Math.max(8, 45 - Math.floor(score / 3));
  return Math.max(5, base + (position - 1) * 7);
}

export async function generateToken() {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const count = await QueueEntry.countDocuments({
    token: { $regex: `^T-${date}-` },
  });
  return `T-${date}-${count + 1}`;
}

// Position reflects the real priority ordering used everywhere else:
// higher urgency first, and for equal urgency the patient who joined earlier
// (earlier createdAt) is served first. Counting entries strictly "ahead"
// guarantees every patient gets a unique, correct position (no ties).
export async function getQueuePosition(entry) {
  const ahead = await QueueEntry.countDocuments({
    _id: { $ne: entry._id },
    status: { $in: ACTIVE_STATUSES },
    $or: [
      { urgencyScore: { $gt: entry.urgencyScore } },
      { urgencyScore: entry.urgencyScore, createdAt: { $lt: entry.createdAt } },
    ],
  });
  return ahead + 1;
}

export function mapQueueEntry(entry) {
  return {
    id: entry._id.toString(),
    token: entry.token,
    patientName: entry.user?.fullName,
    symptoms: entry.symptoms,
    severity: entry.severity,
    notes: entry.notes,
    urgencyScore: entry.urgencyScore,
    priorityLevel: entry.priorityLevel,
    recommendation: entry.recommendation,
    detectedSymptoms: entry.detectedSymptoms,
    aiSummary: entry.aiSummary,
    prescription: entry.prescription,
    simplifiedInstructions: entry.simplifiedInstructions,
    followUpRequired: entry.followUpRequired,
    followUpDate: entry.followUpDate,
    followUpNotes: entry.followUpNotes,
    status: entry.status,
    createdAt: entry.createdAt,
  };
}

export async function buildQueueStatus(entry) {
  const position = await getQueuePosition(entry);
  const waitMinutes = formatWaitMinutes(position, entry.urgencyScore);

  return {
    entry: mapQueueEntry(entry),
    queuePosition: position,
    estimatedWaitMinutes: waitMinutes,
    patientsAhead: Math.max(0, position - 1),
  };
}
