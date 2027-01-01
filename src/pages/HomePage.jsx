import React, { useState } from 'react';
import { ArrowRight, Search, Sparkles, Video, ShieldCheck, CalendarCheck } from 'lucide-react';
import { DOCTORS, QUICK_SYMPTOMS, SPECIALTIES } from '../data/doctors.js';
import DoctorCard from '../components/DoctorCard.jsx';

export default function HomePage({ onNavigate, onBook, onVideoCall, onAskAiPrompt }) {
  const [heroQuery, setHeroQuery] = useState('');
  const [activeSpecialty, setActiveSpecialty] = useState('all');

  const filteredDoctors =
    activeSpecialty === 'all'
      ? DOCTORS
      : DOCTORS.filter(
          (d) => d.specialtyId === activeSpecialty || d.secondarySpecialties?.includes(activeSpecialty)
        );

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const q = heroQuery.trim();
    if (!q) {
      onNavigate('doctors');
      return;
    }
    onAskAiPrompt(q);
  };

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <div className="hero-eyebrow">Pediatric Telehealth for Modern Families</div>
            <h1>Trusted kids’ doctors, right when your child needs care</h1>
            <p className="hero-subtitle">
              Book verified pediatricians, connect over calm HD video calls from home, and ask our Jibo AI Helper
              about everyday fevers, coughs, rashes, or vaccines anytime.
            </p>

            <div className="hero-cta-row">
              <button type="button" className="btn btn-primary btn-lg" onClick={() => onNavigate('doctors')}>
                <CalendarCheck size={18} aria-hidden="true" />
                <span>Book a Doctor</span>
              </button>
              <button type="button" className="btn btn-secondary btn-lg" onClick={() => onNavigate('assistant')}>
                <Sparkles size={18} aria-hidden="true" />
                <span>Ask AI Helper</span>
              </button>
            </div>

            <search>
              <form className="quick-search-bar" onSubmit={handleHeroSearch}>
                <Search size={18} color="#64787B" aria-hidden="true" />
                <label htmlFor="hero-symptom-input" className="visually-hidden">
                  Ask about a symptom or find a pediatric specialist
                </label>
                <input
                  id="hero-symptom-input"
                  type="search"
                  placeholder="Try: “mild fever 101°F” or “night cough”..."
                  value={heroQuery}
                  onChange={(e) => setHeroQuery(e.target.value)}
                />
                <button type="submit" className="btn btn-primary btn-sm">
                  Ask
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              </form>
            </search>

            <div className="hero-stats">
              <div className="hero-stat">
                <strong>5+</strong>
                <span>Pediatric specialties</span>
              </div>
              <div className="hero-stat">
                <strong>15 min</strong>
                <span>Avg. video wait</span>
              </div>
              <div className="hero-stat">
                <strong>4.9 / 5</strong>
                <span>Parent rating</span>
              </div>
            </div>
          </div>

          <div className="hero-media">
            <div className="hero-photo-frame">
              <img
                src="/images/hero-pediatric.jpg"
                alt="A smiling pediatrician listening to a happy young child sitting with their mother in a bright clinic"
              />
            </div>

            <div className="hero-float-note">
              <div className="hero-float-avatars" aria-hidden="true">
                <img src="/images/doc-anika.jpg" alt="" />
                <img src="/images/doc-rafiq.jpg" alt="" />
                <img src="/images/doc-nusrat.jpg" alt="" />
              </div>
              <div>
                <strong>Pediatricians online</strong>
                <span>Ready for video visits today</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section section-tint">
        <div className="container">
          <div className="section-head">
            <div>
              <h2>Care designed around worried parents</h2>
              <p>From first check at home to a live video consultation in minutes—no crowded waiting rooms.</p>
            </div>
          </div>

          <div className="steps-grid">
            <article className="step-card">
              <div className="step-number">01</div>
              <h3>Check symptoms with AI</h3>
              <p>
                Describe your child’s age and symptoms to Jibo AI Helper for gentle everyday guidance, emergency
                red-flag checks, and a matched specialist recommendation.
              </p>
            </article>

            <article className="step-card">
              <div className="step-number">02</div>
              <h3>Book a time that fits</h3>
              <p>
                Pick a pediatric specialist, choose an online video visit or in-clinic slot, and save your child’s
                age and allergies in one place.
              </p>
            </article>

            <article className="step-card">
              <div className="step-number">03</div>
              <h3>Connect by live video</h3>
              <p>
                Join your secure video room straight from your phone or laptop. Share vitals or photos and keep your
                doctor’s follow-up summary.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <h2>Meet our kids’ specialists</h2>
              <p>Compassionate pediatricians covering newborns, breathing care, nutrition, skin, and milestones.</p>
            </div>
            <button type="button" className="btn btn-secondary" onClick={() => onNavigate('doctors')}>
              View all doctors
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>

          <div className="chip-row" role="group" aria-label="Filter specialists by category">
            {SPECIALTIES.slice(0, 6).map((spec) => (
              <button
                key={spec.id}
                type="button"
                className={`chip ${activeSpecialty === spec.id ? 'is-active' : ''}`}
                onClick={() => setActiveSpecialty(spec.id)}
              >
                {spec.label}
              </button>
            ))}
          </div>

          <div className="doctors-grid">
            {filteredDoctors.slice(0, 3).map((doc) => (
              <DoctorCard key={doc.id} doctor={doc} onBook={onBook} onVideoCall={onVideoCall} />
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: '0.5rem' }}>
        <div className="container">
          <div className="ai-banner">
            <div>
              <h2>Not sure which doctor to book?</h2>
              <p>
                Ask Jibo AI Helper about fever, night coughs, picky eating, rashes, or vaccine schedules. Get calm,
                age-aware general guidance and instant specialist suggestions.
              </p>

              <div className="ai-symptom-chips">
                {QUICK_SYMPTOMS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    className="ai-symptom-chip"
                    onClick={() => onAskAiPrompt(item.prompt)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="ai-preview-card" aria-label="Example AI helper conversation">
              <div className="ai-preview-bubble-user">
                My 4-year-old has a dry cough at night. What should I do?
              </div>
              <div className="ai-preview-bubble-bot">
                Try saline nasal drops and extra warm fluids before bed. For kids over 1 year old, half a teaspoon of
                honey can soothe dryness. Watch for fast breathing or wheezing.
              </div>
              <div className="ai-preview-doc">
                <div className="ai-preview-doc-info">
                  <img src="/images/doc-rafiq.jpg" alt="Dr. Rafiqul Islam" />
                  <div>
                    <strong style={{ display: 'block', fontSize: '0.88rem', color: '#fff' }}>
                      Dr. Rafiqul Islam
                    </strong>
                    <span style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.72)' }}>
                      Breathing & Asthma · Today, 5:15 PM
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-coral btn-sm"
                  onClick={() => onBook(DOCTORS[1])}
                >
                  Book
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section section-warm">
        <div className="container">
          <div className="steps-grid">
            <div style={{ display: 'flex', gap: '0.9rem', alignItems: 'flex-start' }}>
              <ShieldCheck size={28} color="#0D7377" style={{ flexShrink: 0 }} aria-hidden="true" />
              <div>
                <h3 style={{ fontSize: '1.1rem', marginBottom: '0.3rem' }}>Verified child specialists</h3>
                <p style={{ color: 'var(--ink-secondary)', fontSize: '0.92rem' }}>
                  Every pediatrician lists verified medical credentials, hospital affiliations, and Bangla/English care.
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.9rem', alignItems: 'flex-start' }}>
              <Video size={28} color="#0D7377" style={{ flexShrink: 0 }} aria-hidden="true" />
              <div>
                <h3 style={{ fontSize: '1.1rem', marginBottom: '0.3rem' }}>Calm video consultations</h3>
                <p style={{ color: 'var(--ink-secondary)', fontSize: '0.92rem' }}>
                  Test your camera and mic before joining, message notes live, and keep your child comfortable at home.
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.9rem', alignItems: 'flex-start' }}>
              <Sparkles size={28} color="#0D7377" style={{ flexShrink: 0 }} aria-hidden="true" />
              <div>
                <h3 style={{ fontSize: '1.1rem', marginBottom: '0.3rem' }}>Emergency-safe triage</h3>
                <p style={{ color: 'var(--ink-secondary)', fontSize: '0.92rem' }}>
                  Automatic alerts highlight urgent warning signs for infants and breathing concerns right away.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
