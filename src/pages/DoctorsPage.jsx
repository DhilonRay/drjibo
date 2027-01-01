import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { SPECIALTIES } from '../data/doctors.js';
import DoctorCard from '../components/DoctorCard.jsx';

export default function DoctorsPage({ doctors = [], onBook, onVideoCall }) {
  const [query, setQuery] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('q') || '';
  });
  const [specialty, setSpecialty] = useState('all');
  const [todayOnly, setTodayOnly] = useState(false);
  const [femaleOnly, setFemaleOnly] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return doctors.filter((doc) => {
      if (specialty !== 'all' && doc.specialtyId !== specialty && !doc.secondarySpecialties?.includes(specialty)) {
        return false;
      }
      if (todayOnly && !doc.availableToday) return false;
      if (femaleOnly && doc.gender !== 'female') return false;
      if (!q) return true;
      return (
        doc.name.toLowerCase().includes(q) ||
        doc.specialty.toLowerCase().includes(q) ||
        (doc.bio || '').toLowerCase().includes(q) ||
        (doc.hospital || '').toLowerCase().includes(q)
      );
    });
  }, [doctors, query, specialty, todayOnly, femaleOnly]);

  return (
    <>
      <div className="page-header">
        <div className="container">
          <h1>Find a pediatrician</h1>
          <p>Browse kids’ specialists by focus area, availability, or language—and book an online video or clinic visit.</p>
        </div>
      </div>

      <section className="section" style={{ paddingTop: '2rem' }}>
        <div className="container">
          <search>
            <div className="filter-bar">
              <div className="search-input-wrap">
                <Search size={18} aria-hidden="true" />
                <label htmlFor="doctor-search" className="visually-hidden">
                  Search doctors by name, specialty, or symptom
                </label>
                <input
                  id="doctor-search"
                  type="search"
                  placeholder="Search doctor, asthma, rash, newborn..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>

              <div className="toggle-filters">
                <button
                  type="button"
                  className={`chip ${todayOnly ? 'is-active' : ''}`}
                  aria-pressed={todayOnly}
                  onClick={() => setTodayOnly((v) => !v)}
                >
                  Available today
                </button>
                <button
                  type="button"
                  className={`chip ${femaleOnly ? 'is-active' : ''}`}
                  aria-pressed={femaleOnly}
                  onClick={() => setFemaleOnly((v) => !v)}
                >
                  Female doctors
                </button>
              </div>
            </div>
          </search>

          <div className="chip-row" role="group" aria-label="Pediatric specialties">
            {SPECIALTIES.map((spec) => (
              <button
                key={spec.id}
                type="button"
                className={`chip ${specialty === spec.id ? 'is-active' : ''}`}
                onClick={() => setSpecialty(spec.id)}
              >
                {spec.label}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className="empty-card">
              <h3>No doctors match those filters</h3>
              <p style={{ color: 'var(--ink-secondary)' }}>Try clearing your search or viewing all pediatric specialists.</p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setQuery('');
                  setSpecialty('all');
                  setTodayOnly(false);
                  setFemaleOnly(false);
                }}
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="doctors-grid">
              {filtered.map((doc) => (
                <DoctorCard key={doc.id} doctor={doc} onBook={onBook} onVideoCall={onVideoCall} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
