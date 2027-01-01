import React, { useState } from 'react';
import { ArrowRight, Search, Sparkles, Video, ShieldCheck, CalendarCheck, Download, Smartphone } from 'lucide-react';
import { QUICK_SYMPTOMS, SPECIALTIES } from '../data/doctors.js';
import { DEFAULT_SITE_CONTENT } from '../data/siteContent.js';
import DoctorCard from '../components/DoctorCard.jsx';

function isRunningAsInstalledApp() {
  try {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      document.referrer.startsWith('android-app://') ||
      window.location.hostname === 'appassets.androidplatform.net' ||
      Boolean(window.__DRJIBO_STANDALONE__)
    );
  } catch {
    return false;
  }
}

export default function HomePage({
  siteContent,
  doctors = [],
  onNavigate,
  onBook,
  onVideoCall,
  onAskAiPrompt,
}) {
  const [heroQuery, setHeroQuery] = useState('');
  const [activeSpecialty, setActiveSpecialty] = useState('all');
  const inInstalledApp = isRunningAsInstalledApp();

  const content = {
    ...DEFAULT_SITE_CONTENT,
    ...(siteContent || {}),
    stats: siteContent?.stats?.length ? siteContent.stats : DEFAULT_SITE_CONTENT.stats,
    steps: siteContent?.steps?.length ? siteContent.steps : DEFAULT_SITE_CONTENT.steps,
    customSections: Array.isArray(siteContent?.customSections) ? siteContent.customSections : [],
  };

  const filteredDoctors =
    activeSpecialty === 'all'
      ? doctors
      : doctors.filter(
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

  const featuredDoc = doctors[1] || doctors[0];

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <div className="hero-eyebrow">{content.heroEyebrow}</div>
            <h1>{content.heroTitle}</h1>
            <p className="hero-subtitle">{content.heroSubtitle}</p>

            <div className="hero-cta-row">
              <button type="button" className="btn btn-primary btn-lg" onClick={() => onNavigate('doctors')}>
                <CalendarCheck size={18} aria-hidden="true" />
                <span>{content.primaryCtaLabel}</span>
              </button>
              <button type="button" className="btn btn-secondary btn-lg" onClick={() => onNavigate('assistant')}>
                <Sparkles size={18} aria-hidden="true" />
                <span>{content.secondaryCtaLabel}</span>
              </button>
              {!inInstalledApp && (
                <a
                  href="/downloads/drjibo.apk"
                  download="drjibo.apk"
                  className="btn btn-soft btn-lg"
                >
                  <Download size={18} aria-hidden="true" />
                  <span>Download App</span>
                </a>
              )}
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
              {content.stats.map((st, idx) => (
                <div key={idx} className="hero-stat">
                  <strong>{st.value}</strong>
                  <span>{st.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="hero-media">
            <div className="hero-photo-frame">
              <img
                src="/images/hero-pediatric.jpg"
                alt="Dr. Jibo pediatrician listening to a happy young child sitting with their mother in a bright clinic"
                width="1120"
                height="840"
                loading="eager"
                fetchPriority="high"
                decoding="async"
              />
            </div>

            <div className="hero-float-note">
              <div className="hero-float-avatars" aria-hidden="true">
                {doctors.slice(0, 3).map((d) => (
                  <img key={d.id} src={d.photo} alt="" width="36" height="36" loading="eager" decoding="async" />
                ))}
              </div>
              <div>
                <strong>Pediatricians online</strong>
                <span>Ready for video visits today</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {content.customSections.length > 0 && (
        <section className="section" style={{ paddingBlock: '2.25rem' }}>
          <div className="container">
            <div className="steps-grid">
              {content.customSections.map((sec, idx) => (
                <article key={sec.id || idx} className="step-card">
                  <h3>{sec.title}</h3>
                  <p style={{ marginBottom: sec.ctaLabel ? '1rem' : 0 }}>{sec.body}</p>
                  {sec.ctaLabel && (
                    <button
                      type="button"
                      className="btn btn-soft btn-sm"
                      onClick={() => onNavigate(sec.ctaTarget || 'doctors')}
                    >
                      {sec.ctaLabel}
                      <ArrowRight size={14} aria-hidden="true" />
                    </button>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section section-tint">
        <div className="container">
          <div className="section-head">
            <div>
              <h2>{content.stepsTitle}</h2>
              <p>{content.stepsSubtitle}</p>
            </div>
          </div>

          <div className="steps-grid">
            {content.steps.map((step, idx) => (
              <article key={idx} className="step-card">
                <div className="step-number">{step.num || `0${idx + 1}`}</div>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </article>
            ))}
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
              {featuredDoc && (
                <div className="ai-preview-doc">
                  <div className="ai-preview-doc-info">
                    <img src={featuredDoc.photo} alt={featuredDoc.name} />
                    <div>
                      <strong style={{ display: 'block', fontSize: '0.88rem', color: '#fff' }}>
                        {featuredDoc.name}
                      </strong>
                      <span style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.72)' }}>
                        {featuredDoc.specialty} · {featuredDoc.nextSlot}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-coral btn-sm"
                    onClick={() => onBook(featuredDoc)}
                  >
                    Book
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {!inInstalledApp && (
        <section className="section" style={{ paddingTop: '0.5rem' }}>
          <div className="container">
            <div className="app-download-card">
              <div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#A7E8E5', marginBottom: '0.6rem' }}>
                  <Smartphone size={15} aria-hidden="true" />
                  <span>Android App · Lightweight & Fast</span>
                </div>
                <h2>Download the Dr. Jibo App</h2>
                <p>
                  One-tap access to pediatricians, video calls, and Jibo AI Helper right from your home screen—optimized
                  to run smoothly even on budget and older Android phones.
                </p>
                <a
                  href="/downloads/drjibo.apk"
                  download="drjibo.apk"
                  className="btn btn-lg"
                  style={{ background: '#fff', color: '#09585C' }}
                >
                  <Download size={18} aria-hidden="true" />
                  <span>Download Android APK (v2.1 · 1.5 MB)</span>
                </a>
                <div className="app-download-meta">
                  <span>Android 5.0+</span>
                  <span>Direct free download</span>
                  <span>No Play Store needed</span>
                </div>
              </div>

              <div className="app-install-steps">
                <strong>Quick 3-step install</strong>
                <div className="app-install-step">
                  <span className="app-step-badge">1</span>
                  <span>Tap <strong>Download Android APK</strong> above to save <code>drjibo.apk</code>.</span>
                </div>
                <div className="app-install-step">
                  <span className="app-step-badge">2</span>
                  <span>Open the downloaded file and allow <em>Install unknown apps</em> if prompted.</span>
                </div>
                <div className="app-install-step">
                  <span className="app-step-badge">3</span>
                  <span>Tap <strong>Install</strong> and open <strong>Dr. Jibo</strong> from your app drawer.</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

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
