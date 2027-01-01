// Shared pediatric triage & doctor suggestion engine.
// Used by /api/chat as a reliable fallback when GEMINI_API_KEY is not configured,
// and ensures emergency red flags are ALWAYS surfaced immediately.

const RED_FLAG_PATTERNS = [
  /trouble breathing|can.?t breathe|gasping|blue lips|turning blue|rib pulling|stridor/i,
  /seizure|convulsion|unresponsive|won.?t wake|passed out|fainted/i,
  /stiff neck|bulging soft spot|severe headache.*fever/i,
  /blood in vomit|blood in stool|projectile vomit|severe dehydration|no wet diaper/i,
  /swelling of (the )?(lips|tongue|face|throat)|anaphylaxis/i,
];

const INFANT_FEVER_PATTERN = /(newborn|infant|baby|month.?old|week.?old|[12]\s*month).*(fever|temp|100\.4|101|102|103|38|39)/i;

export function detectRedFlag(message = '', ageGroup = '') {
  const text = String(message || '');
  if (RED_FLAG_PATTERNS.some((re) => re.test(text))) {
    return true;
  }
  if (ageGroup === 'infant' && /fever|100\.4|101|102|103|38°?c|39°?c/i.test(text)) {
    return true;
  }
  if (INFANT_FEVER_PATTERN.test(text)) {
    return true;
  }
  return false;
}

export function buildPediatricGuidance(message = '', ageGroup = 'toddler') {
  const text = String(message || '').toLowerCase();
  const isUrgent = detectRedFlag(message, ageGroup);

  if (isUrgent) {
    return {
      urgency: 'urgent',
      reply:
        'What you described needs prompt medical evaluation right away.\n\n' +
        '• **Seek emergency care now** if your child is struggling to breathe, unusually drowsy or unresponsive, having a seizure, showing bluish lips/skin, or is an infant under 3 months with a fever (100.4°F / 38°C or higher).\n' +
        '• In Bangladesh, call **999** or go directly to the nearest pediatric emergency room.\n' +
        '• While heading to care, keep your child upright or in a comfortable safe position, and bring their age, approximate weight, and list of recent medicines.\n\n' +
        'For non-emergency follow-up once stabilized, Dr. Anika Rahman and Dr. Rafiqul Islam are available on Dr. Jibo.',
      suggestedDoctorIds: ['dr-anika-rahman', 'dr-rafiqul-islam'],
      source: 'built-in-guidance',
    };
  }

  if (/fever|temperature|hot|chills|101|102|103|paracetamol|acetaminophen/.test(text)) {
    return {
      urgency: 'soon',
      reply:
        'Here is gentle general guidance for a child with fever:\n\n' +
        '• **Keep them hydrated:** Offer small, frequent sips of water, breast milk, formula, or oral rehydration solution (ORS).\n' +
        '• **Comfort first:** Dress your child in light cotton clothing and keep the room comfortably cool. Avoid ice baths or cold sponging.\n' +
        '• **Track key details:** Write down temperature readings, when the fever started, and whether your child is drinking, urinating normally, and playing between spikes.\n' +
        '• **When to see a doctor today:** Fever lasting more than 48–72 hours, temperature above 102°F (38.9°C), ear pain, rash, or noticeably low energy.\n\n' +
        '*Avoid aspirin in children. Confirm exact weight-based paracetamol or ibuprofen dosing with your pediatrician.*',
      suggestedDoctorIds: ['dr-anika-rahman', 'dr-nusrat-jahan'],
      source: 'built-in-guidance',
    };
  }

  if (/cough|cold|wheez|asthma|breath|congestion|runny nose|phlegm|sneez/.test(text)) {
    return {
      urgency: 'soon',
      reply:
        'Coughs and congestion are very common in kids, especially at night. General comfort steps:\n\n' +
        '• **Clear nasal passages:** Saline nasal drops with gentle suction (for younger kids) can make breathing and sleeping much easier.\n' +
        '• **Warm fluids & mist:** A warm steamy bathroom sit or extra fluids can loosen mucus. For children **over 1 year old only**, half a teaspoon of honey before bed may soothe a dry cough (never give honey under 12 months).\n' +
        '• **Watch for warning signs:** Fast breathing, ribs pulling in while breathing, whistling/wheezing sounds, or a cough lasting more than 7–10 days.\n\n' +
        'Dr. Rafiqul Islam specializes in pediatric breathing and nighttime coughs and can listen and advise via video call.',
      suggestedDoctorIds: ['dr-rafiqul-islam', 'dr-anika-rahman'],
      source: 'built-in-guidance',
    };
  }

  if (/rash|itch|bump|hives|eczema|skin|allergy|red spot|diaper/.test(text)) {
    return {
      urgency: 'routine',
      reply:
        'Childhood rashes can come from viral illnesses, heat, eczema, dry skin, or mild allergies:\n\n' +
        '• **Gentle skin care:** Keep the area clean and cool with fragrance-free cleanser and plain moisturizer. Dress in soft breathable cotton.\n' +
        '• **Take a quick photo in bright light:** This really helps your pediatrician compare how the rash changes over time during a video visit.\n' +
        '• **Avoid scratching:** Trim nails gently and avoid new soaps, lotions, or scented detergents.\n' +
        '• **See a doctor promptly if:** The rash spreads quickly, has blisters or oozing, accompanies a high fever, or includes any lip/face swelling.\n\n' +
        'Dr. Tanvir Ahmed can review skin concerns clearly over a quick HD video consultation.',
      suggestedDoctorIds: ['dr-tanvir-ahmed', 'dr-anika-rahman'],
      source: 'built-in-guidance',
    };
  }

  if (/vaccin|immuniz|shot|epi|schedule|polio|bcg|mmr|rotavirus|booster/.test(text)) {
    return {
      urgency: 'routine',
      reply:
        'Here is a quick overview of the typical Bangladesh EPI & common optional child vaccines (always confirm your child’s exact card with your pediatrician):\n\n' +
        '• **At birth:** BCG, OPV-0 (and Hep-B where advised)\n' +
        '• **6, 10 & 14 weeks:** Pentavalent (DPT-HepB-Hib), PCV, OPV, plus optional Rotavirus\n' +
        '• **9 months & 15 months:** Measles–Rubella (MR) doses\n' +
        '• **Optional boosters (6–24 months):** Flu, Hepatitis A, Varicella (chickenpox), Typhoid, and MMR\n\n' +
        'Bring a photo of your child’s vaccination card to a quick consultation with Dr. Nusrat Jahan to plan catch-up or upcoming doses smoothly.',
      suggestedDoctorIds: ['dr-nusrat-jahan', 'dr-anika-rahman'],
      source: 'built-in-guidance',
    };
  }

  if (/eat|food|appetite|weight|milk|breast|solid|tummy|stomach|vomit|diarrhea|constipat|nutrition/.test(text)) {
    return {
      urgency: 'routine',
      reply:
        'Changes in appetite and picky eating phases are very normal between ages 1 and 5:\n\n' +
        '• **Follow a calm routine:** Offer 3 small meals and 2 predictable snacks rather than constant grazing.\n' +
        '• **Watch milk volume:** After age 1, too much milk can crowd out iron-rich solid foods. Keep whole milk to roughly 2 small cups a day alongside water.\n' +
        '• **Keep meals pressure-free:** Pair one familiar favorite with a tiny taste of something new.\n' +
        '• **Book a visit if:** Your child has stalled weight gain, persistent vomiting/diarrhea, pale energy, or pain while eating.\n\n' +
        'Dr. Nusrat Jahan specializes in child nutrition, feeding transitions, and healthy growth tracking.',
      suggestedDoctorIds: ['dr-nusrat-jahan', 'dr-anika-rahman'],
      source: 'built-in-guidance',
    };
  }

  if (/sleep|speech|talk|milestone|behavior|focus|tantrum|autism|headache|walk|development/.test(text)) {
    return {
      urgency: 'routine',
      reply:
        'Every child grows at their own pace, and checking early brings great reassurance:\n\n' +
        '• **Protect predictable bedtime cues:** A dim room, calm story, and steady bedtime help reset frequent night wakings.\n' +
        '• **Encourage back-and-forth play:** Naming everyday objects, singing, reading aloud, and reducing passive screen time strongly support early speech.\n' +
        '• **Track milestones gently:** Note the words, gestures, or sleep patterns you want to discuss before your call.\n\n' +
        'Dr. Sadia Karim focuses on child development, speech readiness, sleep routines, and pediatric neuro-wellness.',
      suggestedDoctorIds: ['dr-sadia-karim', 'dr-anika-rahman'],
      source: 'built-in-guidance',
    };
  }

  return {
    urgency: 'routine',
    reply:
      'I’m here to help you think through general child health questions and connect you with the right pediatrician.\n\n' +
      'To give you more tailored information, feel free to share:\n' +
      '• Your child’s **age**\n' +
      '• The **main symptom** and how long it has been going on\n' +
      '• Whether they have a **fever**, are drinking fluids well, and their usual energy level\n\n' +
      'For a personalized medical checkup, you can book an online video visit with one of our verified pediatricians below.',
    suggestedDoctorIds: ['dr-anika-rahman', 'dr-nusrat-jahan'],
    source: 'built-in-guidance',
  };
}
