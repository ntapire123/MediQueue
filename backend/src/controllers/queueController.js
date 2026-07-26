import QueueEntry from '../models/QueueEntry.js';
import { analyzeSymptoms, generateSimpleInstructions } from '../services/gemini.js';
import { isValidObjectId } from '../utils/mongo.js';
import {
  ACTIVE_STATUSES,
  buildQueueStatus,
  formatWaitMinutes,
  generateToken,
  mapQueueEntry,
  priorityFromScore,
} from '../utils/queueHelpers.js';

function validateSymptoms(symptoms) {
  if (!Array.isArray(symptoms) || symptoms.length === 0) {
    return 'At least one symptom is required';
  }
  return null;
}

export async function analyze(req, res) {
  const { symptoms, severity, notes } = req.body;
  const error = validateSymptoms(symptoms);
  if (error) return res.status(400).json({ error });

  const analysis = await analyzeSymptoms({
    symptoms,
    severity: severity ?? 5,
    notes: notes || '',
  });

  res.json({ analysis });
}

export async function joinQueue(req, res) {
  const { symptoms, severity, notes } = req.body;
  const error = validateSymptoms(symptoms);
  if (error) return res.status(400).json({ error });

  const active = await QueueEntry.findOne({
    user: req.user.id,
    status: { $in: ACTIVE_STATUSES },
  });

  if (active) {
    return res.status(409).json({ error: 'You already have an active queue entry' });
  }

  const analysis = await analyzeSymptoms({
    symptoms,
    severity: severity ?? 5,
    notes: notes || '',
  });

  const token = await generateToken();
  // Keep the priority level in lockstep with the urgency score so the queue
  // ordering is always consistent and functional, even if the AI returns a
  // level that disagrees with the score it produced.
  const priorityLevel = priorityFromScore(analysis.urgencyScore);
  const entry = await QueueEntry.create({
    token,
    user: req.user.id,
    symptoms,
    severity: severity ?? 5,
    notes: notes || null,
    urgencyScore: analysis.urgencyScore,
    priorityLevel,
    recommendation: analysis.recommendation,
    detectedSymptoms: analysis.detectedSymptoms,
    aiSummary: analysis.summary,
  });

  await entry.populate('user', 'fullName');
  const status = await buildQueueStatus(entry);
  res.status(201).json(status);
}

export async function getMyStatus(req, res) {
  const entry = await QueueEntry.findOne({
    user: req.user.id,
    status: { $in: ACTIVE_STATUSES },
  })
    .populate('user', 'fullName')
    .sort({ createdAt: -1 });

  if (!entry) {
    return res.json({ entry: null });
  }

  const status = await buildQueueStatus(entry);
  res.json(status);
}

export async function getHistory(req, res) {
  const entries = await QueueEntry.find({ user: req.user.id })
    .populate('user', 'fullName')
    .sort({ createdAt: -1 });

  res.json({ history: entries.map(mapQueueEntry) });
}

export async function getProviderQueue(req, res) {
  const entries = await QueueEntry.find({
    status: { $in: ACTIVE_STATUSES },
  })
    .populate('user', 'fullName')
    .sort({ urgencyScore: -1, createdAt: 1 });

  const mapped = entries.map((entry, index) => ({
    ...mapQueueEntry(entry),
    queuePosition: index + 1,
    estimatedWaitMinutes: formatWaitMinutes(index + 1, entry.urgencyScore),
  }));

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const dailyThroughput = await QueueEntry.countDocuments({
    createdAt: { $gte: startOfDay },
  });

  const stats = {
    waiting: mapped.length,
    critical: mapped.filter((e) => e.urgencyScore >= 80).length,
    dailyThroughput,
  };

  res.json({
    entries: mapped,
    stats,
    activePatient: mapped[0] || null,
  });
}

export async function updateStatus(req, res) {
  const { status, prescription, followUp } = req.body;
  const allowed = ['waiting', 'called', 'completed', 'cancelled'];

  if (!isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid resource id' });
  }

  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  const updateFields = { status };
  if (prescription !== undefined) {
    updateFields.prescription = prescription || null;
    if (prescription) {
      updateFields.simplifiedInstructions = await generateSimpleInstructions(prescription);
    } else {
      updateFields.simplifiedInstructions = null;
    }
  }

  if (followUp !== undefined) {
    const required = Boolean(followUp && followUp.required);
    updateFields.followUpRequired = required;
    updateFields.followUpDate = required ? followUp.date || null : null;
    updateFields.followUpNotes = required ? followUp.notes || null : null;
  }

  const entry = await QueueEntry.findByIdAndUpdate(
    req.params.id,
    updateFields,
    { new: true }
  ).populate('user', 'fullName');

  if (!entry) {
    return res.status(404).json({ error: 'Queue entry not found' });
  }

  res.json({ entry: mapQueueEntry(entry) });
}

export async function getAllEntries(req, res) {
  const entries = await QueueEntry.find({})
    .populate('user', 'fullName email dateOfBirth')
    .sort({ createdAt: -1 });

  const mapped = entries.map((entry) => {
    const base = mapQueueEntry(entry);
    return {
      ...base,
      patientEmail: entry.user?.email || 'N/A',
      patientDob: entry.user?.dateOfBirth || 'N/A',
    };
  });

  res.json({ entries: mapped });
}

export async function getEntryByToken(req, res) {
  const { token } = req.params;
  const entry = await QueueEntry.findOne({ token })
    .populate('user', 'fullName email dateOfBirth');

  if (!entry) {
    return res.status(404).json({ error: 'Queue token not found' });
  }

  const base = mapQueueEntry(entry);
  res.json({
    entry: {
      ...base,
      patientEmail: entry.user?.email || 'N/A',
      patientDob: entry.user?.dateOfBirth || 'N/A',
    },
  });
}
