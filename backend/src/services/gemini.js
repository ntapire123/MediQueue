import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = process.env.GOOGLE_API_KEY;

if (!apiKey) {
  console.warn('GOOGLE_API_KEY is not set — AI triage will use fallback scoring.');
}

const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

const TRIAGE_PROMPT = `You are a medical triage assistant for an emergency department queue system.
Analyze the patient's reported symptoms and return ONLY valid JSON with this exact shape:
{
  "urgencyScore": <integer 0-100>,
  "priorityLevel": "<CRITICAL|HIGH|MEDIUM|LOW>",
  "recommendation": "<one sentence clinical recommendation>",
  "detectedSymptoms": ["<symptom1>", "<symptom2>"],
  "summary": "<brief triage summary>"
}

Scoring guide:
- 80-100: CRITICAL (life-threatening, immediate attention)
- 60-79: HIGH (urgent, seen soon)
- 40-59: MEDIUM (moderate urgency)
- 0-39: LOW (non-urgent)

Do not include markdown, code fences, or extra text. JSON only.`;

function parseGeminiJson(text) {
  const cleaned = text.replace(/```json\n?|\n?```/g, '').trim();
  return JSON.parse(cleaned);
}

function fallbackTriage({ symptoms, severity, notes }) {
  const base = Math.min(100, severity * 8 + symptoms.length * 5);
  const criticalSymptoms = ['Chest Pain', 'Shortness of Breath', 'Injury / Trauma'];
  const hasCritical = symptoms.some((s) => criticalSymptoms.includes(s));
  const urgencyScore = Math.min(100, hasCritical ? base + 25 : base);

  let priorityLevel = 'LOW';
  if (urgencyScore >= 80) priorityLevel = 'CRITICAL';
  else if (urgencyScore >= 60) priorityLevel = 'HIGH';
  else if (urgencyScore >= 40) priorityLevel = 'MEDIUM';

  return {
    urgencyScore,
    priorityLevel,
    recommendation:
      urgencyScore >= 80
        ? 'Immediate medical attention recommended'
        : urgencyScore >= 60
          ? 'Urgent evaluation recommended'
          : 'Routine evaluation appropriate',
    detectedSymptoms: symptoms,
    summary: notes || `Patient reports ${symptoms.join(', ')} with severity ${severity}/10.`,
  };
}

export async function analyzeSymptoms({ symptoms, severity, notes }) {
  if (!genAI) {
    return fallbackTriage({ symptoms, severity, notes });
  }

  const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    generationConfig: { responseMimeType: 'application/json' },
  });

  const userMessage = `Symptoms: ${symptoms.join(', ')}
Severity (1-10): ${severity}
Additional notes: ${notes || 'None'}`;

  try {
    const result = await model.generateContent([
      { text: TRIAGE_PROMPT },
      { text: userMessage },
    ]);
    const text = result.response.text();
    const parsed = parseGeminiJson(text);

    return {
      urgencyScore: Math.max(0, Math.min(100, Math.round(parsed.urgencyScore))),
      priorityLevel: parsed.priorityLevel || 'MEDIUM',
      recommendation: parsed.recommendation || 'Please await clinical evaluation.',
      detectedSymptoms: Array.isArray(parsed.detectedSymptoms)
        ? parsed.detectedSymptoms
        : symptoms,
      summary: parsed.summary || '',
    };
  } catch (err) {
    console.error('Gemini triage failed, using fallback:', err.message);
    return fallbackTriage({ symptoms, severity, notes });
  }
}

const SIMPLIFY_PROMPT = `You are a medical assistant. You are given a doctor's clinical prescription or recommendation notes (which may contain medical abbreviations like 'qd', 'bid', 'tid', 'prn', 'po', chemical names, and complex clinical jargon).
Your task is to translate this prescription into very clear, friendly, simple, and patient-centered instructions in plain English.
Explain:
1. What the medicine is and what it does (in simple terms).
2. Exactly how and when to take it, including details like with or without food.
3. Any warnings or basic lifestyle recommendations mentioned (like avoiding cold drinks, resting, etc.).
Keep the response relatively brief, compassionate, and easy to read for a layperson.
Do not include any markdown headings or extra introductory text. Start directly with the simplified explanation.`;

function fallbackSimplify(prescription) {
  let text = prescription;
  text = text.replace(/\bqd\b/gi, 'once daily');
  text = text.replace(/\bbid\b/gi, 'twice daily');
  text = text.replace(/\btid\b/gi, 'three times daily');
  text = text.replace(/\bqid\b/gi, 'four times daily');
  text = text.replace(/\bprn\b/gi, 'as needed');
  text = text.replace(/\bpo\b/gi, 'by mouth');
  text = text.replace(/\bpc\b/gi, 'after meals');
  text = text.replace(/\bac\b/gi, 'before meals');
  text = text.replace(/\bhs\b/gi, 'at bedtime');
  
  return `Please follow these clinical instructions: ${text}.`;
}

export async function generateSimpleInstructions(prescription) {
  if (!prescription) return '';
  if (!genAI) {
    return fallbackSimplify(prescription);
  }

  const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
  });

  try {
    const result = await model.generateContent([
      { text: SIMPLIFY_PROMPT },
      { text: `Doctor's Notes: ${prescription}` },
    ]);
    return result.response.text().trim();
  } catch (err) {
    console.error('Gemini prescription simplification failed, using fallback:', err.message);
    return fallbackSimplify(prescription);
  }
}
