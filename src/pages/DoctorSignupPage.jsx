import React, { useEffect, useState } from 'react';
import { CheckCircle2, Stethoscope, ShieldCheck, ArrowRight, ExternalLink, Upload, Trash2 } from 'lucide-react';
import { SPECIALTIES } from '../data/doctors.js';
import {
  getMyDoctorApplication,
  getStandaloneUrl,
  isEmbeddedFrame,
  submitDoctorApplication,
} from '../lib/firebase.js';
import { processDoctorPhoto } from '../lib/imageUpload.js';

export default function DoctorSignupPage({
  user,
  siteContent,
  isFirebaseConfigured,
  onGoogleSignIn,
  onNavigate,
}) {
  const [existingApp, setExistingApp] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showOpenLink, setShowOpenLink] = useState(() => isEmbeddedFrame());

  const [name, setName] = useState('');
  const [bmdcReg, setBmdcReg] = useState('');
  const [credentials, setCredentials] = useState('MBBS, MD (Pediatrics)');
  const [specialty, setSpecialty] = useState('General Pediatrics & Newborn Care');
  const [specialtyId, setSpecialtyId] = useState('general');
  const [experienceYears, setExperienceYears] = useState('5');
  const [feeBdt, setFeeBdt] = useState('900');
  const [hospital, setHospital] = useState('');
  const [gender, setGender] = useState('female');
  const [languages, setLanguages] = useState('English, Bangla');
  const [photo, setPhoto] = useState('');
  const [bio, setBio] = useState('');

  useEffect(() => {
    if (user?.displayName && !name) {
      setName(user.displayName.startsWith('Dr.') ? user.displayName : `Dr. ${user.displayName}`);
    }
    if (user && isFirebaseConfigured) {
      getMyDoctorApplication(user.uid).then((app) => {
        if (app) setExistingApp(app);
      });
    }
  }, [user, isFirebaseConfigured]);

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg('');
    setUploadingPhoto(true);
    try {
      const dataUrl = await processDoctorPhoto(file);
      setPhoto(dataUrl);
    } catch (err) {
      setErrorMsg(err?.message || 'Could not process image file.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const isApkWebView =
    typeof window !== 'undefined' && window.location.hostname === 'appassets.androidplatform.net';

  const handleGoogle = async () => {
    setErrorMsg('');
    if (isApkWebView) {
      setShowOpenLink(true);
      setErrorMsg('Google requires your system browser to verify your account. Tap below to open the Doctor Sign Up portal.');
      return;
    }
    setLoading(true);
    try {
      await onGoogleSignIn('doctor');
    } catch (err) {
      const code = err?.code || '';
      if (code === 'app/firebase-not-configured') {
        setErrorMsg('Sign-in is awaiting Firebase configuration.');
      } else {
        setShowOpenLink(true);
        setErrorMsg('Please allow popups or open Dr. Jibo in a full browser tab to sign in.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!e.currentTarget.checkValidity()) {
      e.currentTarget.reportValidity();
      return;
    }
    const cleanName = name.trim();
    const cleanBmdc = bmdcReg.trim();
    const cleanCreds = credentials.trim();
    const cleanSpec = specialty.trim();
    const cleanBio = bio.trim();
    if (!cleanName || !cleanBmdc || !cleanCreds || !cleanSpec || !cleanBio) {
      setErrorMsg('Please fill in all required doctor profile fields.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: cleanName.slice(0, 120),
        bmdcReg: cleanBmdc.slice(0, 40),
        credentials: cleanCreds.slice(0, 120),
        specialty: cleanSpec.slice(0, 80),
        specialtyId,
        experienceYears: Math.min(80, Math.max(0, Number(experienceYears) || 0)),
        feeBdt: Math.min(1000000, Math.max(0, Number(feeBdt) || 0)),
        hospital: hospital.trim().slice(0, 160),
        gender,
        languages: languages
          .split(',')
          .map((s) => s.trim().slice(0, 40))
          .filter(Boolean)
          .slice(0, 10),
        photo: photo || '',
        bio: cleanBio.slice(0, 600),
      };
      if (isFirebaseConfigured) {
        await submitDoctorApplication(payload);
      }
      setExistingApp({ ...payload, status: 'pending' });
    } catch (err) {
      setErrorMsg(err?.message || 'Could not submit application. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="login-shell">
      <div className="login-visual">
        <img
          src="/images/doc-anika.jpg"
          alt="A smiling pediatrician in a bright clinic coat ready for online consultations"
        />
        <div className="login-visual-overlay">
          <div style={{ fontSize: '0.82rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#A7E8E5', marginBottom: '0.5rem' }}>
            Doctor Portal
          </div>
          <h2>Care for more children, from your own schedule</h2>
          <p>
            Join Dr. Jibo’s verified pediatric network. Upload your own profile photo, offer online video visits or
            in-clinic bookings, and reach families across Bangladesh.
          </p>
        </div>
      </div>

      <div className="login-panel" style={{ paddingBlock: '2rem' }}>
        <div className="login-card" style={{ maxWidth: 520 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              {siteContent?.logoUrl ? (
                <img
                  src={siteContent.logoUrl}
                  alt="Dr. Jibo"
                  style={{ maxHeight: 38, maxWidth: 150, width: 'auto', objectFit: 'contain', borderRadius: 6 }}
                />
              ) : (
                <>
                  <span className="brand-mark" aria-hidden="true">
                    <Stethoscope size={20} />
                  </span>
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.22rem', fontWeight: 700 }}>
                    Doctor Sign Up
                  </span>
                </>
              )}
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate('login')}
            >
              Parent Login <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>

          {existingApp ? (
            <div className="form-stack" style={{ textAlign: 'center', alignItems: 'center', paddingBlock: '1rem' }}>
              {existingApp.photo ? (
                <img
                  src={existingApp.photo}
                  alt={existingApp.name}
                  style={{ width: 76, height: 76, borderRadius: 18, objectFit: 'cover' }}
                />
              ) : (
                <CheckCircle2 size={50} color="#217A4D" aria-hidden="true" />
              )}
              <h1>Application {existingApp.status}</h1>
              <p style={{ color: 'var(--ink-secondary)' }}>
                Thank you, <strong>{existingApp.name}</strong> (BMDC #{existingApp.bmdcReg}). Our Super Admin team
                reviews pediatric credentials before listing profiles publicly on Dr. Jibo.
              </p>
              <span className={`status-tag status-${existingApp.status === 'approved' ? 'confirmed' : existingApp.status === 'rejected' ? 'cancelled' : 'completed'}`}>
                {existingApp.status}
              </span>
              <button type="button" className="btn btn-primary" onClick={() => onNavigate('home')}>
                Return to Home
              </button>
            </div>
          ) : !user && isFirebaseConfigured ? (
            <>
              <div>
                <h1>Join Dr. Jibo as a pediatrician</h1>
                <p style={{ color: 'var(--ink-secondary)', marginTop: '0.35rem', fontSize: '0.93rem' }}>
                  First, verify your account with Google, then upload your photo and submit your BMDC credentials.
                </p>
              </div>
              <button type="button" className="google-btn" onClick={handleGoogle} disabled={loading}>
                <span>{loading ? 'Connecting...' : 'Continue with Google to Apply'}</span>
              </button>
              {errorMsg && <div className="notice-banner notice-urgent" role="alert">{errorMsg}</div>}
              {showOpenLink && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <a
                    href={isApkWebView ? 'https://drjibo.com/doctor-signup?ext=1' : getStandaloneUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-secondary"
                  >
                    <ExternalLink size={16} aria-hidden="true" />{' '}
                    {isApkWebView ? 'Open drjibo.com to Apply' : 'Open in Browser to Sign In'}
                  </a>
                  {isApkWebView && (
                    <a
                      href="https://drjibo.vercel.app/doctor-signup?ext=1"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-ghost btn-sm"
                    >
                      Backup link: drjibo.vercel.app
                    </a>
                  )}
                </div>
              )}
              <ul className="login-benefits">
                <li><ShieldCheck size={16} color="#217A4D" aria-hidden="true" /> Verified BMDC pediatrician badge</li>
                <li><CheckCircle2 size={16} color="#217A4D" aria-hidden="true" /> Upload your own profile portrait</li>
                <li><CheckCircle2 size={16} color="#217A4D" aria-hidden="true" /> Direct referrals from Jibo AI Helper</li>
              </ul>
            </>
          ) : (
            <form className="form-stack" onSubmit={handleSubmit}>
              <div>
                <h1 style={{ fontSize: '1.55rem' }}>Complete your doctor profile</h1>
                <p style={{ color: 'var(--ink-secondary)', fontSize: '0.88rem', marginTop: '0.2rem' }}>
                  Submitted applications appear in the Super Admin dashboard for verification.
                </p>
              </div>

              <div className="upload-box">
                <div className="upload-preview-avatar">
                  {photo ? (
                    <img src={photo} alt="Doctor portrait preview" />
                  ) : (
                    <Stethoscope size={24} color="#0D7377" aria-hidden="true" />
                  )}
                </div>
                <div style={{ flex: 1 }}>
                  <strong style={{ display: 'block', fontSize: '0.92rem' }}>Profile photo</strong>
                  <span style={{ display: 'block', fontSize: '0.8rem', color: 'var(--ink-muted)', marginBottom: '0.45rem' }}>
                    Upload JPG, PNG, JPEG, WebP, or any photo format
                  </span>
                  <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                    <label className="btn btn-soft btn-sm" style={{ cursor: 'pointer' }}>
                      <Upload size={14} aria-hidden="true" />
                      <span>{uploadingPhoto ? 'Processing...' : photo ? 'Change Photo' : 'Upload Photo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="visually-hidden"
                        onChange={handlePhotoUpload}
                      />
                    </label>
                    {photo && (
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPhoto('')}>
                        <Trash2 size={14} aria-hidden="true" /> Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="form-grid-2">
                <div className="field">
                  <label htmlFor="doc-name">Full name *</label>
                  <input id="doc-name" required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder="Dr. Kamrul Hasan" />
                </div>
                <div className="field">
                  <label htmlFor="doc-bmdc">BMDC Reg. No. *</label>
                  <input id="doc-bmdc" required maxLength={40} value={bmdcReg} onChange={(e) => setBmdcReg(e.target.value)} placeholder="A-12345" />
                </div>
              </div>

              <div className="form-grid-2">
                <div className="field">
                  <label htmlFor="doc-creds">Credentials *</label>
                  <input id="doc-creds" required maxLength={120} value={credentials} onChange={(e) => setCredentials(e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="doc-cat">Primary focus *</label>
                  <select id="doc-cat" value={specialtyId} onChange={(e) => setSpecialtyId(e.target.value)}>
                    {SPECIALTIES.filter((s) => s.id !== 'all').map((s) => (
                      <option key={s.id} value={s.id}>{s.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="field">
                <label htmlFor="doc-spec">Specialty title *</label>
                <input id="doc-spec" required maxLength={80} value={specialty} onChange={(e) => setSpecialty(e.target.value)} />
              </div>

              <div className="form-grid-3">
                <div className="field">
                  <label htmlFor="doc-exp">Years exp.</label>
                  <input id="doc-exp" type="number" min="0" max="80" value={experienceYears} onChange={(e) => setExperienceYears(e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="doc-fee">Fee (৳) *</label>
                  <input id="doc-fee" type="number" min="0" required value={feeBdt} onChange={(e) => setFeeBdt(e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="doc-gender">Gender</label>
                  <select id="doc-gender" value={gender} onChange={(e) => setGender(e.target.value)}>
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              <div className="form-grid-2">
                <div className="field">
                  <label htmlFor="doc-hosp">Hospital / Chamber</label>
                  <input id="doc-hosp" maxLength={160} value={hospital} onChange={(e) => setHospital(e.target.value)} placeholder="Dhaka Shishu Hospital" />
                </div>
                <div className="field">
                  <label htmlFor="doc-lang">Languages</label>
                  <input id="doc-lang" value={languages} onChange={(e) => setLanguages(e.target.value)} />
                </div>
              </div>

              <div className="field">
                <label htmlFor="doc-bio">Short bio *</label>
                <textarea id="doc-bio" required maxLength={600} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Briefly describe your pediatric experience and areas you love helping parents with..." />
              </div>

              {errorMsg && <div className="notice-banner notice-urgent" role="alert">{errorMsg}</div>}

              <button type="submit" className="btn btn-primary btn-lg" disabled={loading || uploadingPhoto}>
                {loading ? 'Submitting...' : 'Submit Doctor Application'}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
