import QueueEntry from '../models/QueueEntry.js';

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

export async function getQueuePosition(entry) {
  const ahead = await QueueEntry.countDocuments({
    status: 'waiting',
    urgencyScore: { $gt: entry.urgencyScore },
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
