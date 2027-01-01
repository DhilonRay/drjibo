import { GoogleGenAI } from '@google/genai';
import { buildPediatricGuidance, detectRedFlag } from '../src/lib/assistant.js';

const DOCTOR_CATALOG_SUMMARY = [
  '- dr-anika-rahman: Dr. Anika Rahman — General Pediatrics & Newborn Care (fevers, infants, ear pain, general checkups)',
  '- dr-rafiqul-islam: Dr. Rafiqul Islam — Pediatric Pulmonology & Asthma (coughs, wheezing, breathing, seasonal colds)',
  '- dr-nusrat-jahan: Dr. Nusrat Jahan — Nutrition, Growth & Vaccination (picky eating, feeding, weight gain, tummy, vaccine schedules)',
  '- dr-tanvir-ahmed: Dr. Tanvir Ahmed — Pediatric Skin & Allergy Care (rashes, eczema, diaper rash, hives, allergies)',
  '- dr-sadia-karim: Dr. Sadia Karim — Child Development & Sleep (speech, milestones, sleep routines, headaches, behavior)',
  '- dr-farhana-yasmin: Dr. Farhana Yasmin — Senior Child Specialist & Fever Care (viral fever, dengue, throat/ear infections, general care)',
  '- dr-kamrul-hasan: Dr. Kamrul Hasan — Childhood Injury & General Care (minor injuries, umbilical care, surgical second opinions)',
  '- dr-mehreen-sultana: Dr. Mehreen Sultana — Infant Feeding & Picky Eaters (solid food transitions, growth charts, weight gain)',
  '- dr-imran-chowdhury: Dr. Imran Chowdhury — Asthma, Sinus & Allergy Specialist (dust allergy, sinus, inhalers, recurrent colds)',
  '- dr-sharmin-akter: Dr. Sharmin Akter — Newborn & Premature Baby Care (jaundice, breastfeeding, premature babies, early vaccines)',
].join('\n');

const SYSTEM_INSTRUCTION = `You are Jibo AI Helper, a warm, reassuring pediatric health information assistant for parents on the Dr. Jibo platform (focused on families in Bangladesh and online care worldwide).

Rules:
1. Give clear, concise, parent-friendly general health guidance tailored to the child's age group.
2. NEVER diagnose definitively or prescribe specific prescription medication doses. Mention weight-based dosing should be confirmed with a pediatrician.
3. Always flag emergency warning signs clearly (trouble breathing, unresponsive/lethargy, seizures, bluish lips, infant <3 months with fever >= 100.4°F / 38°C) and advise calling 999 or going to the nearest emergency room.
4. Keep responses short and scannable with short bullet points.
5. Return ONLY a strict JSON object with keys:
   - "reply": string (markdown bullet points allowed)
   - "urgency": "routine" | "soon" | "urgent"
   - "suggestedDoctorIds": array of 1 to 2 matching IDs from the list below.

Available pediatricians:
${DOCTOR_CATALOG_SUMMARY}`;

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = typeof req.body === 'string' ? safeParse(req.body) : req.body || {};
  const message = String(body.message || '').trim().slice(0, 1200);
  const ageGroup = String(body.ageGroup || 'toddler').slice(0, 30);

  if (!message) {
    return res.status(400).json({ error: 'Message is required.' });
  }

  // Always check emergency red flags deterministically first.
  if (detectRedFlag(message, ageGroup)) {
    return res.status(200).json(buildPediatricGuidance(message, ageGroup));
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(200).json(buildPediatricGuidance(message, ageGroup));
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Child age group: ${ageGroup}\nParent question: ${message}`,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        temperature: 0.4,
      },
    });

    const parsed = safeParse(response.text);
    if (parsed && typeof parsed.reply === 'string') {
      const validIds = new Set([
        'dr-anika-rahman',
        'dr-rafiqul-islam',
        'dr-nusrat-jahan',
        'dr-tanvir-ahmed',
        'dr-sadia-karim',
        'dr-farhana-yasmin',
        'dr-kamrul-hasan',
        'dr-mehreen-sultana',
        'dr-imran-chowdhury',
        'dr-sharmin-akter',
      ]);
      const suggestedDoctorIds = Array.isArray(parsed.suggestedDoctorIds)
        ? parsed.suggestedDoctorIds.filter((id) => validIds.has(id)).slice(0, 2)
        : ['dr-anika-rahman'];

      return res.status(200).json({
        reply: parsed.reply,
        urgency: ['routine', 'soon', 'urgent'].includes(parsed.urgency) ? parsed.urgency : 'routine',
        suggestedDoctorIds: suggestedDoctorIds.length ? suggestedDoctorIds : ['dr-anika-rahman'],
        source: 'gemini-ai',
      });
    }

    return res.status(200).json(buildPediatricGuidance(message, ageGroup));
  } catch (err) {
    console.error('AI assistant error:', err?.message || err);
    return res.status(200).json(buildPediatricGuidance(message, ageGroup));
  }
}

function safeParse(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
