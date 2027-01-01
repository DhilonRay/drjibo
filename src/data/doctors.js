export const SPECIALTIES = [
  { id: 'all', label: 'All Specialists' },
  { id: 'general', label: 'General & Fever' },
  { id: 'newborn', label: 'Newborn & Infant' },
  { id: 'respiratory', label: 'Breathing & Asthma' },
  { id: 'nutrition', label: 'Nutrition & Vaccines' },
  { id: 'skin', label: 'Skin & Allergy' },
  { id: 'development', label: 'Growth & Development' },
];

export const DOCTORS = [
  {
    id: 'dr-anika-rahman',
    name: 'Dr. Anika Rahman',
    credentials: 'MBBS, MD (Pediatrics)',
    specialty: 'General Pediatrics & Newborn Care',
    specialtyId: 'newborn',
    secondarySpecialties: ['general'],
    experienceYears: 12,
    feeBdt: 900,
    rating: 4.9,
    reviewsCount: 342,
    languages: ['English', 'Bangla'],
    hospital: 'Jibo Children’s Care, Dhanmondi',
    availableToday: true,
    videoReady: true,
    gender: 'female',
    nextSlot: 'Today, 4:30 PM',
    slots: ['10:00 AM', '11:30 AM', '4:30 PM', '6:00 PM', '8:15 PM'],
    photo: '/images/doc-anika.jpg',
    bio: 'Specialist in newborn checkups, fevers, ear infections, and reassuring first-time parents through late-night worries.',
  },
  {
    id: 'dr-rafiqul-islam',
    name: 'Dr. Rafiqul Islam',
    credentials: 'MBBS, FCPS (Child Health)',
    specialty: 'Pediatric Pulmonology & Asthma',
    specialtyId: 'respiratory',
    secondarySpecialties: ['general'],
    experienceYears: 15,
    feeBdt: 1100,
    rating: 4.9,
    reviewsCount: 289,
    languages: ['English', 'Bangla'],
    hospital: 'Square Child Clinic, Panthapath',
    availableToday: true,
    videoReady: true,
    gender: 'male',
    nextSlot: 'Today, 5:15 PM',
    slots: ['10:30 AM', '2:00 PM', '5:15 PM', '7:00 PM', '9:00 PM'],
    photo: '/images/doc-rafiq.jpg',
    bio: 'Helps families manage persistent coughs, childhood asthma, wheezing, and seasonal respiratory infections safely.',
  },
  {
    id: 'dr-nusrat-jahan',
    name: 'Dr. Nusrat Jahan',
    credentials: 'MBBS, DCH, MPH',
    specialty: 'Nutrition, Growth & Vaccination',
    specialtyId: 'nutrition',
    secondarySpecialties: ['newborn', 'general'],
    experienceYears: 9,
    feeBdt: 800,
    rating: 4.8,
    reviewsCount: 215,
    languages: ['English', 'Bangla'],
    hospital: 'Jibo Family Hub, Banani',
    availableToday: true,
    videoReady: true,
    gender: 'female',
    nextSlot: 'Today, 3:45 PM',
    slots: ['9:30 AM', '12:00 PM', '3:45 PM', '5:30 PM', '7:45 PM'],
    photo: '/images/doc-nusrat.jpg',
    bio: 'Focused on picky eating, infant feeding plans, healthy weight gain, tummy troubles, and EPI/optional vaccination schedules.',
  },
  {
    id: 'dr-tanvir-ahmed',
    name: 'Dr. Tanvir Ahmed',
    credentials: 'MBBS, MD (Dermatology)',
    specialty: 'Pediatric Skin & Allergy Care',
    specialtyId: 'skin',
    secondarySpecialties: ['general'],
    experienceYears: 10,
    feeBdt: 950,
    rating: 4.8,
    reviewsCount: 178,
    languages: ['English', 'Bangla'],
    hospital: 'Evercare Kids Wing, Bashundhara',
    availableToday: false,
    videoReady: true,
    gender: 'male',
    nextSlot: 'Tomorrow, 11:00 AM',
    slots: ['11:00 AM', '1:30 PM', '4:00 PM', '6:30 PM'],
    photo: '/images/doc-tanvir.jpg',
    bio: 'Gentle care for eczema, diaper rash, hives, insect bites, viral rashes, and childhood food or dust allergies.',
  },
  {
    id: 'dr-sadia-karim',
    name: 'Dr. Sadia Karim',
    credentials: 'MBBS, FCPS (Neuro-Pediatrics)',
    specialty: 'Child Development & Sleep',
    specialtyId: 'development',
    secondarySpecialties: ['newborn'],
    experienceYears: 11,
    feeBdt: 1200,
    rating: 5.0,
    reviewsCount: 164,
    languages: ['English', 'Bangla'],
    hospital: 'Jibo Wellness Center, Gulshan',
    availableToday: true,
    videoReady: true,
    gender: 'female',
    nextSlot: 'Today, 6:45 PM',
    slots: ['11:00 AM', '3:00 PM', '6:45 PM', '8:30 PM'],
    photo: '/images/doc-sadia.jpg',
    bio: 'Supports speech milestones, toddler sleep routines, learning focus, headaches, and neurological peace of mind.',
  },
];

export const AGE_GROUPS = [
  { id: 'infant', label: '0–12 months', short: 'Infant' },
  { id: 'toddler', label: '1–3 years', short: 'Toddler' },
  { id: 'preschool', label: '4–5 years', short: 'Preschool' },
  { id: 'school', label: '6–12 years', short: 'School-age' },
  { id: 'teen', label: '13–17 years', short: 'Teen' },
];

export const QUICK_SYMPTOMS = [
  { label: 'Fever & chills', prompt: 'My child has had a mild fever of 101°F since last night. What should I do and which doctor should we see?' },
  { label: 'Persistent cough', prompt: 'My 4-year-old has a dry cough that gets worse at night. How can I help them sleep and when should I book a doctor?' },
  { label: 'Skin rash or hives', prompt: 'Small itchy red bumps appeared on my toddler’s arms today. Could it be an allergy or viral rash?' },
  { label: 'Vaccine schedule', prompt: 'What vaccinations are typically due between 6 and 18 months in Bangladesh?' },
  { label: 'Not eating well', prompt: 'My 2-year-old suddenly refuses solid food and drinks mostly milk. How can I support healthy nutrition?' },
  { label: 'Sleep & milestones', prompt: 'My 3-year-old wakes up frequently at night and speaks only a few two-word phrases. Should we consult a specialist?' },
];

export function getDoctorById(id) {
  return DOCTORS.find((doc) => doc.id === id) || DOCTORS[0];
}

export function getDoctorsByIds(ids = []) {
  return ids.map((id) => DOCTORS.find((doc) => doc.id === id)).filter(Boolean);
}

export function getUpcomingDates(count = 5) {
  const days = [];
  const now = new Date();
  for (let i = 0; i < count; i += 1) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    const iso = d.toISOString().slice(0, 10);
    const dayLabel =
      i === 0
        ? 'Today'
        : i === 1
          ? 'Tomorrow'
          : d.toLocaleDateString('en-US', { weekday: 'short' });
    const dateLabel = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    days.push({ iso, dayLabel, dateLabel });
  }
  return days;
}
