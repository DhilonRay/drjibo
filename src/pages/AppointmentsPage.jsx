import React, { useState } from 'react';
import { Video, CalendarCheck, Plus, Trash2, Baby, LogIn } from 'lucide-react';
import { AGE_GROUPS, getDoctorById } from '../data/doctors.js';

export default function AppointmentsPage({
  user,
  isFirebaseConfigured,
  doctors = [],
  appointments = [],
  childrenProfiles = [],
  onCancelAppointment,
  onAddChild,
  onRemoveChild,
  onJoinVideo,
  onNavigate,
}) {
  const [tab, setTab] = useState('visits');
  const [showAddChild, setShowAddChild] = useState(false);
  const [name, setName] = useState('');
  const [ageLabel, setAgeLabel] = useState('');
  const [ageGroup, setAgeGroup] = useState('toddler');
  const [bloodGroup, setBloodGroup] = useState('');
  const [allergies, setAllergies] = useState('');
  const [saving, setSaving] = useState(false);

  const handleChildSubmit = async (e) => {
    e.preventDefault();
    if (!e.currentTarget.checkValidity()) {
      e.currentTarget.reportValidity();
      return;
    }
    setSaving(true);
    try {
      await onAddChild({
        name: name.trim(),
        ageLabel: ageLabel.trim(),
        ageGroup,
        bloodGroup: bloodGroup.trim(),
        allergies: allergies.trim(),
        notes: '',
      });
      setName('');
      setAgeLabel('');
      setBloodGroup('');
      setAllergies('');
      setShowAddChild(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <div className="container">
          <h1>My visits & child profiles</h1>
          <p>Keep upcoming video consultations, clinic bookings, and your children’s health notes organized together.</p>
        </div>
      </div>

      <section className="section" style={{ paddingTop: '2rem' }}>
        <div className="container">
          {isFirebaseConfigured && !user && (
            <div className="notice-banner notice-info" style={{ marginBottom: '1.5rem', justifyContent: 'space-between', flexWrap: 'wrap' }}>
              <span>Sign in to view and sync your booked appointments and child health profiles across devices.</span>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate('login')}>
                <LogIn size={15} aria-hidden="true" />
                <span>Sign in</span>
              </button>
            </div>
          )}

          <div className="tabs-bar" role="tablist" aria-label="Visits and profiles">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'visits'}
              className={`tab-btn ${tab === 'visits' ? 'is-active' : ''}`}
              onClick={() => setTab('visits')}
            >
              Appointments ({appointments.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'children'}
              className={`tab-btn ${tab === 'children' ? 'is-active' : ''}`}
              onClick={() => setTab('children')}
            >
              Child Profiles ({childrenProfiles.length})
            </button>
          </div>

          {tab === 'visits' ? (
            appointments.length === 0 ? (
              <div className="empty-card">
                <CalendarCheck size={42} color="#0D7377" aria-hidden="true" />
                <h3>No appointments booked yet</h3>
                <p style={{ color: 'var(--ink-secondary)' }}>
                  Browse our pediatric specialists or ask Jibo AI Helper to match the right doctor for your child.
                </p>
                <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                  <button type="button" className="btn btn-primary" onClick={() => onNavigate('doctors')}>
                    Find a doctor
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => onNavigate('assistant')}>
                    Ask AI Helper
                  </button>
                </div>
              </div>
            ) : (
              <div className="appointment-list">
                {appointments.map((appt) => {
                  const doc = doctors.find((d) => d.id === appt.doctorId) || getDoctorById(appt.doctorId);
                  return (
                    <article key={appt.id} className="appointment-card">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.95rem' }}>
                        <img
                          src={doc.photo || appt.doctorPhoto || '/images/doc-anika.jpg'}
                          alt={appt.doctorName}
                          style={{ width: 58, height: 58, borderRadius: 16, objectFit: 'cover' }}
                        />
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
                            <strong style={{ fontSize: '1.05rem' }}>{appt.doctorName}</strong>
                            <span className={`status-tag status-${appt.status}`}>{appt.status}</span>
                          </div>
                          <div style={{ fontSize: '0.86rem', color: 'var(--teal-700)', fontWeight: 600 }}>
                            {appt.childName} ({appt.childAge}) · {appt.visitType === 'video' ? 'Online Video' : 'In-Clinic'}
                          </div>
                          <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)', marginTop: '0.15rem' }}>
                            {appt.date} · {appt.timeSlot} · {appt.reason}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        {appt.status === 'confirmed' && appt.visitType === 'video' && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => onJoinVideo(doc, appt)}
                          >
                            <Video size={15} aria-hidden="true" />
                            <span>Join Call</span>
                          </button>
                        )}
                        {appt.status === 'confirmed' && (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => onCancelAppointment(appt.id)}
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )
          ) : (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                <p style={{ color: 'var(--ink-secondary)' }}>
                  Add your children’s details once to speed up appointment booking.
                </p>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setShowAddChild((v) => !v)}
                >
                  <Plus size={16} aria-hidden="true" />
                  <span>{showAddChild ? 'Close form' : 'Add child'}</span>
                </button>
              </div>

              {showAddChild && (
                <form
                  className="form-stack"
                  onSubmit={handleChildSubmit}
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-lg)',
                    padding: '1.35rem',
                    marginBottom: '1.35rem',
                  }}
                >
                  <div className="form-grid-2">
                    <div className="field">
                      <label htmlFor="ch-name">Child’s name *</label>
                      <input id="ch-name" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
                    </div>
                    <div className="field">
                      <label htmlFor="ch-age">Age *</label>
                      <input
                        id="ch-age"
                        required
                        maxLength={40}
                        placeholder="e.g. 3 years"
                        value={ageLabel}
                        onChange={(e) => setAgeLabel(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="form-grid-2">
                    <div className="field">
                      <label htmlFor="ch-group">Age group</label>
                      <select id="ch-group" value={ageGroup} onChange={(e) => setAgeGroup(e.target.value)}>
                        {AGE_GROUPS.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.short} ({g.label})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="ch-blood">Blood group (optional)</label>
                      <input
                        id="ch-blood"
                        maxLength={10}
                        placeholder="e.g. O+"
                        value={bloodGroup}
                        onChange={(e) => setBloodGroup(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="field">
                    <label htmlFor="ch-allergies">Known allergies (optional)</label>
                    <input
                      id="ch-allergies"
                      maxLength={300}
                      placeholder="Peanuts, penicillin, dust, or none"
                      value={allergies}
                      onChange={(e) => setAllergies(e.target.value)}
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowAddChild(false)}>
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                      {saving ? 'Saving...' : 'Save profile'}
                    </button>
                  </div>
                </form>
              )}

              {childrenProfiles.length === 0 ? (
                <div className="empty-card">
                  <Baby size={40} color="#0D7377" aria-hidden="true" />
                  <h3>No child profiles yet</h3>
                  <p style={{ color: 'var(--ink-secondary)' }}>Save your child’s age and allergies for faster visits.</p>
                </div>
              ) : (
                <div className="profiles-grid">
                  {childrenProfiles.map((c) => (
                    <article key={c.id} className="profile-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h3 style={{ fontSize: '1.15rem' }}>{c.name}</h3>
                        <button
                          type="button"
                          className="icon-close-btn"
                          style={{ width: 32, height: 32 }}
                          aria-label={`Remove ${c.name}`}
                          onClick={() => onRemoveChild(c.id)}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      </div>
                      <span style={{ color: 'var(--teal-700)', fontWeight: 600, fontSize: '0.9rem' }}>
                        {c.ageLabel} {c.bloodGroup ? `· Blood ${c.bloodGroup}` : ''}
                      </span>
                      <span style={{ color: 'var(--ink-secondary)', fontSize: '0.86rem' }}>
                        Allergies: {c.allergies || 'None listed'}
                      </span>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
