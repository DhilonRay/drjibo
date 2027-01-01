import React, { useEffect, useRef, useState } from 'react';
import { X, Video, Building2, CheckCircle2, CalendarCheck } from 'lucide-react';
import { getUpcomingDates } from '../data/doctors.js';

export default function BookingDialog({
  open,
  doctor,
  initialVisitType = 'video',
  childrenProfiles = [],
  user,
  isFirebaseConfigured,
  onClose,
  onConfirm,
  onGoToCall,
  onGoToLogin,
}) {
  const dialogRef = useRef(null);
  const dates = getUpcomingDates(5);

  const [visitType, setVisitType] = useState(initialVisitType);
  const [selectedDate, setSelectedDate] = useState(dates[0].iso);
  const [selectedSlot, setSelectedSlot] = useState(doctor?.slots?.[0] || '4:30 PM');
  const [childName, setChildName] = useState('');
  const [childAge, setChildAge] = useState('');
  const [childWeight, setChildWeight] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      setVisitType(initialVisitType);
      setSelectedSlot(doctor?.slots?.[0] || '4:30 PM');
      setSelectedDate(dates[0].iso);
      setErrorMsg('');
      setConfirmedBooking(null);
      if (childrenProfiles.length > 0 && !childName) {
        setChildName(childrenProfiles[0].name);
        setChildAge(childrenProfiles[0].ageLabel);
      }
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, doctor, initialVisitType]);

  // Light dismiss fallback for browsers lacking <dialog closedby="any">
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const outside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    const onDown = (e) => {
      pressedOutside = outside(e);
    };
    const onUp = (e) => {
      if (pressedOutside && outside(e)) dialog.close();
    };
    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  const handleClose = () => {
    if (dialogRef.current) {
      dialogRef.current.returnValue = '';
    }
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const form = e.currentTarget;
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    if (!childName.trim() || !childAge.trim() || !reason.trim()) {
      setErrorMsg('Please fill in your child’s name, age, and reason for visit.');
      return;
    }

    setSubmitting(true);
    try {
      const booking = {
        doctorId: doctor.id,
        doctorName: doctor.name,
        doctorSpecialty: doctor.specialty,
        doctorPhoto: doctor.photo,
        visitType,
        date: selectedDate,
        timeSlot: selectedSlot,
        childName: childName.trim(),
        childAge: childAge.trim(),
        childWeight: childWeight.trim(),
        reason: reason.trim(),
        feeBdt: doctor.feeBdt,
      };
      const saved = await onConfirm(booking);
      setConfirmedBooking(saved || booking);
    } catch (err) {
      if (err?.message === 'FIREBASE_NOT_CONFIGURED' || err?.code === 'app/firebase-not-configured') {
        setErrorMsg('Cloud sign-in is being connected for this preview. Please try again after setup completes.');
      } else if (err?.code === 'auth/popup-closed-by-user') {
        setErrorMsg('Sign-in was cancelled. Click Confirm Booking when you are ready.');
      } else {
        setErrorMsg(err?.message || 'Could not complete booking. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="booking-dialog"
      closedby="any"
      aria-labelledby="booking-dialog-title"
      onClose={handleClose}
    >
      <div className="dialog-header">
        <h1 id="booking-dialog-title">
          {confirmedBooking ? 'Appointment confirmed' : `Book with ${doctor?.name || 'Specialist'}`}
        </h1>
        <button
          type="button"
          className="icon-close-btn"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close booking dialog"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="dialog-body">
        {confirmedBooking ? (
          <div className="form-stack" style={{ alignItems: 'center', textAlign: 'center', paddingBlock: '0.75rem' }}>
            <CheckCircle2 size={54} color="#217A4D" aria-hidden="true" />
            <div>
              <h2 style={{ fontSize: '1.45rem', marginBottom: '0.35rem' }}>You’re all set!</h2>
              <p style={{ color: 'var(--ink-secondary)' }}>
                {confirmedBooking.childName} ({confirmedBooking.childAge}) is booked with{' '}
                <strong>{confirmedBooking.doctorName}</strong>.
              </p>
            </div>

            <div className="notice-banner notice-info" style={{ width: '100%', justifyContent: 'center', flexWrap: 'wrap' }}>
              <CalendarCheck size={17} aria-hidden="true" />
              <span>
                {confirmedBooking.date} · {confirmedBooking.timeSlot} ·{' '}
                {confirmedBooking.visitType === 'video' ? 'Online Video Call' : 'In-Clinic Visit'} · ৳
                {confirmedBooking.feeBdt}
              </span>
            </div>

            {!isFirebaseConfigured && (
              <div className="notice-banner notice-warn" style={{ width: '100%', textAlign: 'left' }}>
                Saved in this preview session. Connect your Firebase project variables in Vercel so bookings sync across
                devices and logins.
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', marginTop: '0.4rem' }}>
              {confirmedBooking.visitType === 'video' && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    dialogRef.current?.close();
                    onGoToCall(doctor, confirmedBooking);
                  }}
                >
                  <Video size={16} aria-hidden="true" />
                  <span>Open Video Room</span>
                </button>
              )}
              <button type="button" className="btn btn-secondary" onClick={() => dialogRef.current?.close()}>
                Done
              </button>
            </div>
          </div>
        ) : (
          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            {doctor && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.85rem',
                  padding: '0.85rem',
                  background: 'var(--bg-tint)',
                  borderRadius: 'var(--radius-md)',
                }}
              >
                <img
                  src={doctor.photo}
                  alt={doctor.name}
                  style={{ width: 52, height: 52, borderRadius: 14, objectFit: 'cover' }}
                />
                <div style={{ flex: 1 }}>
                  <strong style={{ display: 'block', fontSize: '0.98rem' }}>{doctor.name}</strong>
                  <span style={{ fontSize: '0.84rem', color: 'var(--teal-700)' }}>{doctor.specialty}</span>
                </div>
                <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.12rem' }}>৳{doctor.feeBdt}</strong>
              </div>
            )}

            {isFirebaseConfigured && !user && (
              <div className="notice-banner notice-info">
                <span>
                  You’ll be asked to sign in with Google when confirming so your booking is safely saved to your parent
                  account.{' '}
                  <button
                    type="button"
                    style={{
                      background: 'none',
                      border: 0,
                      padding: 0,
                      color: 'inherit',
                      textDecoration: 'underline',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                    onClick={() => {
                      dialogRef.current?.close();
                      onGoToLogin();
                    }}
                  >
                    Sign in now
                  </button>
                </span>
              </div>
            )}

            <fieldset className="choice-fieldset">
              <legend>Consultation type</legend>
              <div className="visit-type-grid">
                <label className={`radio-card ${visitType === 'video' ? 'is-selected' : ''}`}>
                  <input
                    type="radio"
                    name="visitType"
                    value="video"
                    checked={visitType === 'video'}
                    onChange={() => setVisitType('video')}
                  />
                  <Video size={18} color="#0D7377" aria-hidden="true" />
                  <span>
                    <strong style={{ display: 'block', fontSize: '0.9rem' }}>Online Video Call</strong>
                    <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>Join from home</span>
                  </span>
                </label>

                <label className={`radio-card ${visitType === 'clinic' ? 'is-selected' : ''}`}>
                  <input
                    type="radio"
                    name="visitType"
                    value="clinic"
                    checked={visitType === 'clinic'}
                    onChange={() => setVisitType('clinic')}
                  />
                  <Building2 size={18} color="#0D7377" aria-hidden="true" />
                  <span>
                    <strong style={{ display: 'block', fontSize: '0.9rem' }}>In-Clinic Visit</strong>
                    <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>Dhaka chamber</span>
                  </span>
                </label>
              </div>
            </fieldset>

            <div>
              <span className="field-legend" style={{ display: 'block', marginBottom: '0.45rem' }}>
                Select date
              </span>
              <div className="date-strip">
                {dates.map((d) => (
                  <button
                    key={d.iso}
                    type="button"
                    className={`slot-btn ${selectedDate === d.iso ? 'is-selected' : ''}`}
                    onClick={() => setSelectedDate(d.iso)}
                  >
                    {d.dayLabel}
                    <span>{d.dateLabel}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="field-legend" style={{ display: 'block', marginBottom: '0.45rem' }}>
                Select time (BST)
              </span>
              <div className="time-grid">
                {(doctor?.slots || ['10:00 AM', '4:30 PM', '6:00 PM']).map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    className={`chip ${selectedSlot === slot ? 'is-active' : ''}`}
                    onClick={() => setSelectedSlot(slot)}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            {childrenProfiles.length > 0 && (
              <div>
                <span className="field-legend" style={{ display: 'block', marginBottom: '0.4rem' }}>
                  Quick-fill saved child
                </span>
                <div className="chip-row" style={{ marginBottom: 0 }}>
                  {childrenProfiles.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className="chip"
                      onClick={() => {
                        setChildName(c.name);
                        setChildAge(c.ageLabel);
                      }}
                    >
                      {c.name} ({c.ageLabel})
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="bk-child-name">Child’s name *</label>
                <span className="field-hint">First name or full name</span>
                <input
                  id="bk-child-name"
                  name="childName"
                  type="text"
                  required
                  maxLength={100}
                  autoFocus
                  value={childName}
                  onChange={(e) => setChildName(e.target.value)}
                />
                <div className="error-msg">Please enter your child’s name.</div>
              </div>

              <div className="field">
                <label htmlFor="bk-child-age">Child’s age *</label>
                <span className="field-hint">Example: 18 months or 5 years</span>
                <input
                  id="bk-child-age"
                  name="childAge"
                  type="text"
                  required
                  maxLength={40}
                  value={childAge}
                  onChange={(e) => setChildAge(e.target.value)}
                />
                <div className="error-msg">Please include your child’s age.</div>
              </div>
            </div>

            <div className="field">
              <label htmlFor="bk-weight">Approximate weight (optional)</label>
              <span className="field-hint">Helpful for pediatric dosing advice, e.g. 14 kg</span>
              <input
                id="bk-weight"
                name="childWeight"
                type="text"
                maxLength={30}
                value={childWeight}
                onChange={(e) => setChildWeight(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="bk-reason">Symptoms or reason for visit *</label>
              <textarea
                id="bk-reason"
                name="reason"
                required
                maxLength={600}
                placeholder="Fever since yesterday, mild cough, vaccination check..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
              <div className="error-msg">Please share a short note about why you’re booking.</div>
            </div>

            {errorMsg && (
              <div className="notice-banner notice-urgent" role="alert">
                {errorMsg}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '0.25rem' }}>
              <button type="button" className="btn btn-secondary" onClick={() => dialogRef.current?.close()}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Confirming...' : `Confirm Booking · ৳${doctor?.feeBdt || 900}`}
              </button>
            </div>
          </form>
        )}
      </div>
    </dialog>
  );
}
