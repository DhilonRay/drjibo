import React, { useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  FileEdit,
  Stethoscope,
  Users,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  Save,
  RotateCcw,
  ShieldAlert,
  TrendingUp,
  UserCheck,
  CalendarCheck,
  ArrowUp,
  ArrowDown,
  RefreshCw,
  Upload,
} from 'lucide-react';
import { DOCTORS, SPECIALTIES } from '../data/doctors.js';
import { DEFAULT_SITE_CONTENT } from '../data/siteContent.js';
import {
  loadAdminSnapshot,
  saveSiteContent,
  upsertDoctor,
  deleteDoctorRecord,
  updateDoctorApplicationStatus,
  promoteUserRole,
} from '../lib/firebase.js';
import { processDoctorPhoto, processLogoImage } from '../lib/imageUpload.js';

function getLastSixMonths() {
  const result = [];
  const now = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', { month: 'short' });
    result.push({ key, label, users: 0, active: 0, appointments: 0 });
  }
  return result;
}

const EMPTY_DOCTOR = {
  id: '',
  name: '',
  credentials: 'MBBS, MD (Pediatrics)',
  specialty: 'General Pediatrics',
  specialtyId: 'general',
  experienceYears: 5,
  feeBdt: 900,
  rating: 4.9,
  reviewsCount: 0,
  languages: ['English', 'Bangla'],
  hospital: 'Dr. Jibo Clinic, Dhaka',
  gender: 'female',
  availableToday: true,
  videoReady: true,
  nextSlot: 'Today, 5:00 PM',
  slots: ['10:00 AM', '12:00 PM', '5:00 PM', '7:30 PM'],
  photo: '/images/doc-anika.jpg',
  bio: '',
};

export default function AdminPage({
  user,
  isSuperAdmin,
  isFirebaseConfigured,
  siteContent,
  doctors = [],
  onSiteContentUpdated,
  onDoctorsUpdated,
  onNavigate,
  onGoogleSignIn,
}) {
  const [tab, setTab] = useState('overview');
  const [snapshot, setSnapshot] = useState({ users: [], appointments: [], applications: [] });
  const [loadingData, setLoadingData] = useState(false);
  const [toast, setToast] = useState(null);

  // CMS Editor state
  const [draft, setDraft] = useState(() => ({
    ...DEFAULT_SITE_CONTENT,
    ...(siteContent || {}),
  }));
  const [savingCms, setSavingCms] = useState(false);

  // Doctor CRUD state
  const [editingDoc, setEditingDoc] = useState(null);
  const [savingDoc, setSavingDoc] = useState(false);

  // User search
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');

  useEffect(() => {
    setDraft({
      ...DEFAULT_SITE_CONTENT,
      ...(siteContent || {}),
      stats: siteContent?.stats?.length ? siteContent.stats : DEFAULT_SITE_CONTENT.stats,
      steps: siteContent?.steps?.length ? siteContent.steps : DEFAULT_SITE_CONTENT.steps,
      customSections: Array.isArray(siteContent?.customSections) ? siteContent.customSections : [],
    });
  }, [siteContent]);

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const refreshSnapshot = async () => {
    if (!isFirebaseConfigured || !isSuperAdmin) return;
    setLoadingData(true);
    try {
      const data = await loadAdminSnapshot();
      setSnapshot(data);
    } catch (err) {
      showToast('urgent', err?.message || 'Could not load admin analytics.');
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (isSuperAdmin && isFirebaseConfigured) {
      refreshSnapshot();
    }
  }, [isSuperAdmin, isFirebaseConfigured]);

  const metrics = useMemo(() => {
    const nowMs = Date.now();
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
    const users = snapshot.users || [];
    const appts = snapshot.appointments || [];
    const apps = snapshot.applications || [];

    const activeUsers = users.filter((u) => {
      const t = Date.parse(u.lastActiveAt || u.createdAt || '');
      return Number.isFinite(t) && nowMs - t <= thirtyDaysMs;
    }).length;

    const pendingApps = apps.filter((a) => a.status === 'pending').length;
    const doctorUsers = users.filter((u) => u.role === 'doctor').length;

    const monthly = getLastSixMonths();
    const byKey = new Map(monthly.map((m) => [m.key, m]));

    users.forEach((u) => {
      const createdKey = String(u.createdAt || '').slice(0, 7);
      const activeKey = String(u.lastActiveAt || '').slice(0, 7);
      if (byKey.has(createdKey)) byKey.get(createdKey).users += 1;
      if (byKey.has(activeKey)) byKey.get(activeKey).active += 1;
    });

    appts.forEach((a) => {
      const key = String(a.createdAt || a.date || '').slice(0, 7);
      if (byKey.has(key)) byKey.get(key).appointments += 1;
    });

    const maxBar = Math.max(
      1,
      ...monthly.flatMap((m) => [m.users, m.active, m.appointments])
    );

    return {
      totalUsers: users.length,
      activeUsers,
      totalDoctors: doctors.length,
      doctorUsers,
      pendingApps,
      totalAppointments: appts.length,
      confirmedAppointments: appts.filter((a) => a.status === 'confirmed').length,
      monthly,
      maxBar,
    };
  }, [snapshot, doctors.length]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return (snapshot.users || []).filter((u) => {
      if (userRoleFilter !== 'all' && u.role !== userRoleFilter) return false;
      if (!q) return true;
      return (
        String(u.displayName || '').toLowerCase().includes(q) ||
        String(u.email || '').toLowerCase().includes(q)
      );
    });
  }, [snapshot.users, userSearch, userRoleFilter]);

  // Access gate (allows viewing in unconfigured preview mode only)
  if (isFirebaseConfigured && !isSuperAdmin) {
    return (
      <section className="section">
        <div className="container" style={{ maxWidth: 560 }}>
          <div className="empty-card" style={{ padding: '2.75rem 2rem' }}>
            <ShieldAlert size={48} color="#BE5037" aria-hidden="true" />
            <h1>Super Admin access only</h1>
            <p style={{ color: 'var(--ink-secondary)' }}>
              {user
                ? `Your current account (${user.email}) doesn’t have Super Admin permission for Dr. Jibo.`
                : 'Sign in with your Super Admin Google account to edit website content, manage doctors, and view analytics.'}
            </p>
            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', justifyContent: 'center' }}>
              {!user && (
                <button type="button" className="btn btn-primary" onClick={onGoogleSignIn}>
                  Sign in with Google
                </button>
              )}
              <button type="button" className="btn btn-secondary" onClick={() => onNavigate('home')}>
                Back to website
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // ---- CMS Actions ----
  const handleSaveCms = async (e) => {
    e.preventDefault();
    setSavingCms(true);
    try {
      const cleanContent = {
        ...draft,
        announcementEnabled: Boolean(draft.announcementEnabled),
        customSections: (draft.customSections || []).filter(
          (s) => String(s.title || '').trim() || String(s.body || '').trim()
        ),
      };
      if (isFirebaseConfigured) {
        await saveSiteContent(cleanContent);
      }
      onSiteContentUpdated?.(cleanContent);
      showToast('success', 'Website changes published live!');
    } catch (err) {
      showToast('urgent', err?.message || 'Could not publish changes.');
    } finally {
      setSavingCms(false);
    }
  };

  const handleAddCustomSection = () => {
    setDraft((prev) => ({
      ...prev,
      customSections: [
        ...(prev.customSections || []),
        {
          id: `sec-${Date.now()}`,
          title: 'New Announcement or Service',
          body: 'Write details parents should know—hours, vaccination camps, or seasonal care tips.',
          ctaLabel: 'Book a Doctor',
          ctaTarget: 'doctors',
        },
      ],
    }));
  };

  const handleUpdateCustomSection = (idx, field, val) => {
    setDraft((prev) => ({
      ...prev,
      customSections: prev.customSections.map((sec, i) =>
        i === idx ? { ...sec, [field]: val } : sec
      ),
    }));
  };

  const handleMoveCustomSection = (idx, dir) => {
    setDraft((prev) => {
      const list = [...(prev.customSections || [])];
      const next = idx + dir;
      if (next < 0 || next >= list.length) return prev;
      [list[idx], list[next]] = [list[next], list[idx]];
      return { ...prev, customSections: list };
    });
  };

  const handleRemoveCustomSection = (idx) => {
    setDraft((prev) => ({
      ...prev,
      customSections: prev.customSections.filter((_, i) => i !== idx),
    }));
  };

  // ---- Doctor Actions ----
  const handleSaveDoctor = async (e) => {
    e.preventDefault();
    if (!editingDoc?.name?.trim()) return;
    setSavingDoc(true);
    try {
      const slug =
        editingDoc.id?.trim() ||
        editingDoc.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')
          .slice(0, 64);

      const langs =
        typeof editingDoc.languages === 'string'
          ? editingDoc.languages.split(',').map((s) => s.trim()).filter(Boolean)
          : editingDoc.languages || ['English', 'Bangla'];

      const slots =
        typeof editingDoc.slots === 'string'
          ? editingDoc.slots.split(',').map((s) => s.trim()).filter(Boolean)
          : editingDoc.slots || ['10:00 AM', '5:00 PM'];

      const payload = {
        ...editingDoc,
        id: slug,
        languages: langs.length ? langs : ['English', 'Bangla'],
        slots: slots.length ? slots : ['10:00 AM', '5:00 PM'],
      };

      if (isFirebaseConfigured) {
        await upsertDoctor(payload);
      } else {
        const next = [...doctors.filter((d) => d.id !== payload.id), payload];
        onDoctorsUpdated?.(next);
      }

      setEditingDoc(null);
      showToast('success', `${payload.name} saved to doctor directory.`);
    } catch (err) {
      showToast('urgent', err?.message || 'Could not save doctor.');
    } finally {
      setSavingDoc(false);
    }
  };

  const handleDeleteDoctor = async (docItem) => {
    if (!window.confirm(`Remove ${docItem.name} from Dr. Jibo?`)) return;
    try {
      if (isFirebaseConfigured) {
        await deleteDoctorRecord(docItem.id);
      } else {
        onDoctorsUpdated?.(doctors.filter((d) => d.id !== docItem.id));
      }
      showToast('success', `${docItem.name} removed.`);
    } catch (err) {
      showToast('urgent', err?.message || 'Could not remove doctor.');
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await processLogoImage(file);
      setDraft((prev) => ({ ...prev, logoUrl: dataUrl }));
      showToast('info', 'Logo ready! Click "Publish Website Changes" below to save it live.');
    } catch (err) {
      showToast('urgent', err?.message || 'Could not load logo image.');
    }
  };

  const handleDoctorPhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await processDoctorPhoto(file);
      setEditingDoc((prev) => ({ ...prev, photo: dataUrl }));
      showToast('info', 'Doctor photo uploaded! Click "Save Doctor" to apply.');
    } catch (err) {
      showToast('urgent', err?.message || 'Could not load doctor photo.');
    }
  };

  const handleSeedDoctors = async () => {
    setSavingDoc(true);
    try {
      if (isFirebaseConfigured) {
        await Promise.all(DOCTORS.map((d) => upsertDoctor(d)));
      } else {
        onDoctorsUpdated?.(DOCTORS);
      }
      showToast('success', `Synced all ${DOCTORS.length} demo pediatric specialists to your website!`);
    } catch (err) {
      showToast('urgent', err?.message || 'Could not sync demo doctors.');
    } finally {
      setSavingDoc(false);
    }
  };

  const handleApplicationDecision = async (appItem, status) => {
    try {
      if (status === 'approved') {
        const slug = appItem.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')
          .slice(0, 64);
        await upsertDoctor({
          id: slug || `dr-${appItem.id.slice(0, 8)}`,
          name: appItem.name,
          credentials: appItem.credentials,
          specialty: appItem.specialty,
          specialtyId: appItem.specialtyId,
          secondarySpecialties: ['general'],
          experienceYears: appItem.experienceYears ?? 5,
          feeBdt: appItem.feeBdt ?? 900,
          rating: 5.0,
          reviewsCount: 0,
          languages: appItem.languages || ['English', 'Bangla'],
          hospital: appItem.hospital || 'Online Consultation',
          gender: appItem.gender || 'other',
          availableToday: true,
          videoReady: true,
          nextSlot: 'Today, 5:00 PM',
          slots: ['10:00 AM', '12:00 PM', '5:00 PM', '7:30 PM'],
          photo: appItem.photo || '/images/doc-anika.jpg',
          bio: appItem.bio || '',
          bmdcReg: appItem.bmdcReg || '',
          ownerId: appItem.ownerId || appItem.id,
        });
        await promoteUserRole(appItem.ownerId || appItem.id, 'doctor').catch(() => {});
      }
      await updateDoctorApplicationStatus(appItem.id, status);
      showToast('success', `Application marked ${status}.`);
      refreshSnapshot();
    } catch (err) {
      showToast('urgent', err?.message || 'Action failed.');
    }
  };

  return (
    <>
      <div className="page-header">
        <div className="container" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
          <div>
            <h1>Super Admin Console</h1>
            <p>Edit website content like a builder, manage pediatricians, approve doctor sign-ups, and track monthly growth.</p>
          </div>
          <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('home')}>
              View Live Site
            </button>
            {isFirebaseConfigured && (
              <button type="button" className="btn btn-soft btn-sm" onClick={refreshSnapshot} disabled={loadingData}>
                <RefreshCw size={15} aria-hidden="true" />
                <span>{loadingData ? 'Refreshing...' : 'Refresh Data'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <section className="section" style={{ paddingTop: '1.75rem' }}>
        <div className="container">
          {toast && (
            <div className={`notice-banner notice-${toast.type}`} role="status" style={{ marginBottom: '1.25rem' }}>
              {toast.message}
            </div>
          )}

          {!isFirebaseConfigured && (
            <div className="notice-banner notice-warn" style={{ marginBottom: '1.25rem' }}>
              Preview mode: changes update this browser session. On your live site (`drjibo.com`), edits publish directly to Cloud Firestore.
            </div>
          )}

          <div className="admin-tabs" role="tablist" aria-label="Super Admin sections">
            <button type="button" role="tab" aria-selected={tab === 'overview'} className={`tab-btn ${tab === 'overview' ? 'is-active' : ''}`} onClick={() => setTab('overview')}>
              <LayoutDashboard size={15} aria-hidden="true" />
              <span>Analytics</span>
            </button>
            <button type="button" role="tab" aria-selected={tab === 'cms'} className={`tab-btn ${tab === 'cms' ? 'is-active' : ''}`} onClick={() => setTab('cms')}>
              <FileEdit size={15} aria-hidden="true" />
              <span>Website Builder</span>
            </button>
            <button type="button" role="tab" aria-selected={tab === 'doctors'} className={`tab-btn ${tab === 'doctors' ? 'is-active' : ''}`} onClick={() => setTab('doctors')}>
              <Stethoscope size={15} aria-hidden="true" />
              <span>Doctors ({doctors.length})</span>
            </button>
            <button type="button" role="tab" aria-selected={tab === 'users'} className={`tab-btn ${tab === 'users' ? 'is-active' : ''}`} onClick={() => setTab('users')}>
              <Users size={15} aria-hidden="true" />
              <span>Users ({metrics.totalUsers})</span>
            </button>
          </div>

          {/* ============ TAB 1: ANALYTICS ============ */}
          {tab === 'overview' && (
            <div className="form-stack" style={{ gap: '1.5rem' }}>
              <div className="kpi-grid">
                <article className="kpi-card">
                  <div className="kpi-icon"><Users size={20} /></div>
                  <span className="kpi-label">Total Users</span>
                  <strong className="kpi-value">{metrics.totalUsers}</strong>
                  <span className="kpi-sub">Registered accounts</span>
                </article>

                <article className="kpi-card">
                  <div className="kpi-icon green"><UserCheck size={20} /></div>
                  <span className="kpi-label">Active Users (30d)</span>
                  <strong className="kpi-value">{metrics.activeUsers}</strong>
                  <span className="kpi-sub">Signed in last 30 days</span>
                </article>

                <article className="kpi-card">
                  <div className="kpi-icon coral"><Stethoscope size={20} /></div>
                  <span className="kpi-label">Doctors Listed</span>
                  <strong className="kpi-value">{metrics.totalDoctors}</strong>
                  <span className="kpi-sub">{metrics.pendingApps} pending approval</span>
                </article>

                <article className="kpi-card">
                  <div className="kpi-icon amber"><CalendarCheck size={20} /></div>
                  <span className="kpi-label">Total Bookings</span>
                  <strong className="kpi-value">{metrics.totalAppointments}</strong>
                  <span className="kpi-sub">{metrics.confirmedAppointments} confirmed active</span>
                </article>
              </div>

              <div className="admin-panel-card">
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
                  <div>
                    <h2 style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                      <TrendingUp size={19} color="#0D7377" aria-hidden="true" />
                      Monthly Analytics (Last 6 Months)
                    </h2>
                    <p style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
                      New signups, active users, and booked pediatric appointments by month.
                    </p>
                  </div>
                  <div className="chart-legend">
                    <span><i style={{ background: '#0D7377' }} /> New Users</span>
                    <span><i style={{ background: '#217A4D' }} /> Active Users</span>
                    <span><i style={{ background: '#D96549' }} /> Bookings</span>
                  </div>
                </div>

                <div className="chart-grid" role="img" aria-label="Monthly analytics bar chart">
                  {metrics.monthly.map((m) => (
                    <div key={m.key} className="chart-col">
                      <div className="chart-bars">
                        <div className="chart-bar-wrap" title={`${m.label}: ${m.users} new users`}>
                          <div className="chart-bar" style={{ height: `${Math.max(4, (m.users / metrics.maxBar) * 100)}%`, background: '#0D7377' }} />
                        </div>
                        <div className="chart-bar-wrap" title={`${m.label}: ${m.active} active users`}>
                          <div className="chart-bar" style={{ height: `${Math.max(4, (m.active / metrics.maxBar) * 100)}%`, background: '#217A4D' }} />
                        </div>
                        <div className="chart-bar-wrap" title={`${m.label}: ${m.appointments} bookings`}>
                          <div className="chart-bar" style={{ height: `${Math.max(4, (m.appointments / metrics.maxBar) * 100)}%`, background: '#D96549' }} />
                        </div>
                      </div>
                      <span className="chart-month">{m.label}</span>
                      <span className="chart-nums">{m.users}/{m.active}/{m.appointments}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="admin-panel-card">
                <h2 style={{ fontSize: '1.15rem', marginBottom: '0.85rem' }}>
                  Pending Doctor Sign-Up Applications ({snapshot.applications.filter((a) => a.status === 'pending').length})
                </h2>
                {snapshot.applications.filter((a) => a.status === 'pending').length === 0 ? (
                  <p style={{ color: 'var(--ink-secondary)', fontSize: '0.92rem' }}>
                    No pending applications right now. Pediatricians can apply at <strong>/doctor-signup</strong>.
                  </p>
                ) : (
                  <div className="form-stack">
                    {snapshot.applications
                      .filter((a) => a.status === 'pending')
                      .map((appItem) => (
                        <div key={appItem.id} className="appointment-card" style={{ padding: '1rem' }}>
                          <div>
                            <strong>{appItem.name}</strong> · <span style={{ color: 'var(--teal-700)', fontWeight: 600 }}>{appItem.specialty}</span>
                            <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                              {appItem.credentials} · BMDC #{appItem.bmdcReg} · Fee ৳{appItem.feeBdt} · {appItem.hospital}
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button type="button" className="btn btn-primary btn-sm" onClick={() => handleApplicationDecision(appItem, 'approved')}>
                              <CheckCircle2 size={15} aria-hidden="true" /> Approve
                            </button>
                            <button type="button" className="btn btn-danger btn-sm" onClick={() => handleApplicationDecision(appItem, 'rejected')}>
                              <XCircle size={15} aria-hidden="true" /> Reject
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ============ TAB 2: WEBSITE BUILDER (CMS) ============ */}
          {tab === 'cms' && (
            <form className="form-stack" style={{ gap: '1.4rem' }} onSubmit={handleSaveCms}>
              <div className="admin-panel-card form-stack">
                <div>
                  <h2 style={{ fontSize: '1.15rem' }}>Brand Logo</h2>
                  <p style={{ fontSize: '0.85rem', color: 'var(--ink-secondary)', marginTop: '0.2rem' }}>
                    Upload your own logo as JPG, PNG, JPEG, WebP, SVG, GIF, or any image format. It updates your
                    Header, Footer, Login, and Doctor Sign Up pages immediately after publishing.
                  </p>
                </div>

                <div className="upload-box">
                  <div className="upload-preview-logo">
                    {draft.logoUrl ? (
                      <img src={draft.logoUrl} alt="Current website logo" />
                    ) : (
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700 }}>
                        <span className="brand-mark" style={{ width: 32, height: 32 }} aria-hidden="true">
                          <Stethoscope size={17} />
                        </span>
                        <span>Dr. Jibo</span>
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    <label className="btn btn-primary btn-sm" style={{ cursor: 'pointer' }}>
                      <Upload size={15} aria-hidden="true" />
                      <span>{draft.logoUrl ? 'Replace Logo' : 'Upload Logo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="visually-hidden"
                        onChange={handleLogoUpload}
                      />
                    </label>
                    {draft.logoUrl && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => setDraft((prev) => ({ ...prev, logoUrl: '' }))}
                      >
                        <Trash2 size={14} aria-hidden="true" /> Reset Default
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="admin-panel-card form-stack">
                <h2 style={{ fontSize: '1.15rem' }}>Top Announcement Banner</h2>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    style={{ width: 18, height: 18, accentColor: '#0D7377' }}
                    checked={Boolean(draft.announcementEnabled)}
                    onChange={(e) => setDraft({ ...draft, announcementEnabled: e.target.checked })}
                  />
                  Show top announcement strip across the site
                </label>
                <div className="field">
                  <label htmlFor="cms-announce">Banner text</label>
                  <input
                    id="cms-announce"
                    maxLength={240}
                    value={draft.announcementText || ''}
                    onChange={(e) => setDraft({ ...draft, announcementText: e.target.value })}
                  />
                </div>
              </div>

              <div className="admin-panel-card form-stack">
                <h2 style={{ fontSize: '1.15rem' }}>Hero Section</h2>
                <div className="field">
                  <label htmlFor="cms-eyebrow">Small eyebrow label</label>
                  <input id="cms-eyebrow" maxLength={120} value={draft.heroEyebrow || ''} onChange={(e) => setDraft({ ...draft, heroEyebrow: e.target.value })} />
                </div>
                <div className="field">
                  <label htmlFor="cms-title">Main headline (H1)</label>
                  <input id="cms-title" required maxLength={160} value={draft.heroTitle || ''} onChange={(e) => setDraft({ ...draft, heroTitle: e.target.value })} />
                </div>
                <div className="field">
                  <label htmlFor="cms-subtitle">Subtitle</label>
                  <textarea id="cms-subtitle" required maxLength={500} value={draft.heroSubtitle || ''} onChange={(e) => setDraft({ ...draft, heroSubtitle: e.target.value })} />
                </div>
                <div className="form-grid-2">
                  <div className="field">
                    <label htmlFor="cms-cta1">Primary button text</label>
                    <input id="cms-cta1" maxLength={40} value={draft.primaryCtaLabel || ''} onChange={(e) => setDraft({ ...draft, primaryCtaLabel: e.target.value })} />
                  </div>
                  <div className="field">
                    <label htmlFor="cms-cta2">Secondary button text</label>
                    <input id="cms-cta2" maxLength={40} value={draft.secondaryCtaLabel || ''} onChange={(e) => setDraft({ ...draft, secondaryCtaLabel: e.target.value })} />
                  </div>
                </div>
                <div className="form-grid-3">
                  {(draft.stats || []).slice(0, 3).map((st, idx) => (
                    <div key={idx} className="cms-mini-card">
                      <div className="field">
                        <label htmlFor={`cms-sv-${idx}`}>Stat {idx + 1} value</label>
                        <input
                          id={`cms-sv-${idx}`}
                          value={st.value}
                          onChange={(e) => {
                            const stats = [...draft.stats];
                            stats[idx] = { ...stats[idx], value: e.target.value };
                            setDraft({ ...draft, stats });
                          }}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor={`cms-sl-${idx}`}>Label</label>
                        <input
                          id={`cms-sl-${idx}`}
                          value={st.label}
                          onChange={(e) => {
                            const stats = [...draft.stats];
                            stats[idx] = { ...stats[idx], label: e.target.value };
                            setDraft({ ...draft, stats });
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="admin-panel-card form-stack">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <div>
                    <h2 style={{ fontSize: '1.15rem' }}>Custom Homepage Sections</h2>
                    <p style={{ fontSize: '0.85rem', color: 'var(--ink-secondary)' }}>
                      Add, edit, reorder, or remove custom blocks on your homepage (just like WordPress blocks).
                    </p>
                  </div>
                  <button type="button" className="btn btn-soft btn-sm" onClick={handleAddCustomSection}>
                    <Plus size={15} aria-hidden="true" /> Add Section
                  </button>
                </div>

                {(draft.customSections || []).length === 0 ? (
                  <p style={{ color: 'var(--ink-muted)', fontSize: '0.9rem' }}>
                    No custom sections yet. Click <strong>Add Section</strong> to place a promo, vaccine camp notice, or clinic update on your homepage.
                  </p>
                ) : (
                  <div className="form-stack">
                    {draft.customSections.map((sec, idx) => (
                      <div key={sec.id || idx} className="cms-mini-card form-stack">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <strong>Section #{idx + 1}</strong>
                          <div style={{ display: 'flex', gap: '0.35rem' }}>
                            <button type="button" className="icon-close-btn" style={{ width: 32, height: 32 }} onClick={() => handleMoveCustomSection(idx, -1)} aria-label="Move up"><ArrowUp size={14} /></button>
                            <button type="button" className="icon-close-btn" style={{ width: 32, height: 32 }} onClick={() => handleMoveCustomSection(idx, 1)} aria-label="Move down"><ArrowDown size={14} /></button>
                            <button type="button" className="icon-close-btn" style={{ width: 32, height: 32, color: '#C43225' }} onClick={() => handleRemoveCustomSection(idx)} aria-label="Remove section"><Trash2 size={14} /></button>
                          </div>
                        </div>
                        <div className="field">
                          <label>Title</label>
                          <input value={sec.title} onChange={(e) => handleUpdateCustomSection(idx, 'title', e.target.value)} />
                        </div>
                        <div className="field">
                          <label>Body text</label>
                          <textarea value={sec.body} onChange={(e) => handleUpdateCustomSection(idx, 'body', e.target.value)} />
                        </div>
                        <div className="form-grid-2">
                          <div className="field">
                            <label>Button label (optional)</label>
                            <input value={sec.ctaLabel || ''} onChange={(e) => handleUpdateCustomSection(idx, 'ctaLabel', e.target.value)} />
                          </div>
                          <div className="field">
                            <label>Button destination</label>
                            <select value={sec.ctaTarget || 'doctors'} onChange={(e) => handleUpdateCustomSection(idx, 'ctaTarget', e.target.value)}>
                              <option value="doctors">Doctors page</option>
                              <option value="assistant">AI Helper</option>
                              <option value="call">Video Call</option>
                              <option value="doctor-signup">Doctor Sign Up</option>
                              <option value="login">Parent Sign In</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="admin-panel-card form-stack">
                <h2 style={{ fontSize: '1.15rem' }}>Footer & Emergency Notice</h2>
                <div className="field">
                  <label htmlFor="cms-emerg">Emergency banner text</label>
                  <textarea id="cms-emerg" maxLength={500} value={draft.emergencyText || ''} onChange={(e) => setDraft({ ...draft, emergencyText: e.target.value })} />
                </div>
                <div className="form-grid-3">
                  <div className="field">
                    <label htmlFor="cms-email">Support email</label>
                    <input id="cms-email" type="email" maxLength={160} value={draft.supportEmail || ''} onChange={(e) => setDraft({ ...draft, supportEmail: e.target.value })} />
                  </div>
                  <div className="field">
                    <label htmlFor="cms-hours">Hours</label>
                    <input id="cms-hours" maxLength={80} value={draft.supportHours || ''} onChange={(e) => setDraft({ ...draft, supportHours: e.target.value })} />
                  </div>
                  <div className="field">
                    <label htmlFor="cms-loc">Location label</label>
                    <input id="cms-loc" maxLength={120} value={draft.supportLocation || ''} onChange={(e) => setDraft({ ...draft, supportLocation: e.target.value })} />
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setDraft({ ...DEFAULT_SITE_CONTENT })}>
                  <RotateCcw size={16} aria-hidden="true" /> Reset Defaults
                </button>
                <button type="submit" className="btn btn-primary btn-lg" disabled={savingCms}>
                  <Save size={16} aria-hidden="true" /> {savingCms ? 'Publishing...' : 'Publish Website Changes'}
                </button>
              </div>
            </form>
          )}

          {/* ============ TAB 3: DOCTORS MANAGER ============ */}
          {tab === 'doctors' && (
            <div className="form-stack" style={{ gap: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                <p style={{ color: 'var(--ink-secondary)' }}>
                  Add, edit, or remove pediatric specialists shown across Dr. Jibo.
                </p>
                <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-soft btn-sm" onClick={handleSeedDoctors} disabled={savingDoc}>
                    Sync {DOCTORS.length} Demo Doctors to DB
                  </button>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => setEditingDoc({ ...EMPTY_DOCTOR })}>
                    <Plus size={15} aria-hidden="true" /> Add Doctor
                  </button>
                </div>
              </div>

              {editingDoc && (
                <form className="admin-panel-card form-stack" onSubmit={handleSaveDoctor}>
                  <h2 style={{ fontSize: '1.15rem' }}>{editingDoc.id ? `Edit ${editingDoc.name}` : 'Add New Pediatrician'}</h2>
                  <div className="upload-box">
                    <div className="upload-preview-avatar">
                      {editingDoc.photo ? (
                        <img src={editingDoc.photo} alt="Doctor portrait preview" />
                      ) : (
                        <Stethoscope size={24} color="#0D7377" aria-hidden="true" />
                      )}
                    </div>
                    <div style={{ flex: 1 }}>
                      <strong style={{ display: 'block', fontSize: '0.92rem' }}>Doctor photo</strong>
                      <span style={{ display: 'block', fontSize: '0.8rem', color: 'var(--ink-muted)', marginBottom: '0.45rem' }}>
                        Upload JPG, PNG, JPEG, WebP, or any image format
                      </span>
                      <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                        <label className="btn btn-soft btn-sm" style={{ cursor: 'pointer' }}>
                          <Upload size={14} aria-hidden="true" />
                          <span>Upload Photo</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="visually-hidden"
                            onChange={handleDoctorPhotoUpload}
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                  <div className="form-grid-2">
                    <div className="field">
                      <label>Full name *</label>
                      <input required maxLength={120} value={editingDoc.name} onChange={(e) => setEditingDoc({ ...editingDoc, name: e.target.value })} placeholder="Dr. Farhana Yasmin" />
                    </div>
                    <div className="field">
                      <label>Credentials *</label>
                      <input required maxLength={120} value={editingDoc.credentials} onChange={(e) => setEditingDoc({ ...editingDoc, credentials: e.target.value })} />
                    </div>
                  </div>
                  <div className="form-grid-3">
                    <div className="field">
                      <label>Specialty label *</label>
                      <input required maxLength={80} value={editingDoc.specialty} onChange={(e) => setEditingDoc({ ...editingDoc, specialty: e.target.value })} />
                    </div>
                    <div className="field">
                      <label>Category</label>
                      <select value={editingDoc.specialtyId} onChange={(e) => setEditingDoc({ ...editingDoc, specialtyId: e.target.value })}>
                        {SPECIALTIES.filter((s) => s.id !== 'all').map((s) => (
                          <option key={s.id} value={s.id}>{s.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label>Gender</label>
                      <select value={editingDoc.gender || 'female'} onChange={(e) => setEditingDoc({ ...editingDoc, gender: e.target.value })}>
                        <option value="female">Female</option>
                        <option value="male">Male</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                  </div>
                  <div className="form-grid-2">
                    <div className="field">
                      <label>Consultation fee (৳)</label>
                      <input type="number" min="0" max="1000000" value={editingDoc.feeBdt} onChange={(e) => setEditingDoc({ ...editingDoc, feeBdt: Number(e.target.value) })} />
                    </div>
                    <div className="field">
                      <label>Experience (years)</label>
                      <input type="number" min="0" max="80" value={editingDoc.experienceYears} onChange={(e) => setEditingDoc({ ...editingDoc, experienceYears: Number(e.target.value) })} />
                    </div>
                  </div>
                  <div className="form-grid-2">
                    <div className="field">
                      <label>Hospital / Clinic</label>
                      <input value={editingDoc.hospital} onChange={(e) => setEditingDoc({ ...editingDoc, hospital: e.target.value })} />
                    </div>
                    <div className="field">
                      <label>Next available slot label</label>
                      <input value={editingDoc.nextSlot} onChange={(e) => setEditingDoc({ ...editingDoc, nextSlot: e.target.value })} />
                    </div>
                  </div>
                  <div className="field">
                    <label>Short bio</label>
                    <textarea value={editingDoc.bio} onChange={(e) => setEditingDoc({ ...editingDoc, bio: e.target.value })} />
                  </div>
                  <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 600 }}>
                      <input type="checkbox" checked={Boolean(editingDoc.availableToday)} onChange={(e) => setEditingDoc({ ...editingDoc, availableToday: e.target.checked })} />
                      Available today
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 600 }}>
                      <input type="checkbox" checked={Boolean(editingDoc.videoReady)} onChange={(e) => setEditingDoc({ ...editingDoc, videoReady: e.target.checked })} />
                      Video ready
                    </label>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditingDoc(null)}>Cancel</button>
                    <button type="submit" className="btn btn-primary btn-sm" disabled={savingDoc}>
                      {savingDoc ? 'Saving...' : 'Save Doctor'}
                    </button>
                  </div>
                </form>
              )}

              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Doctor</th>
                      <th>Specialty</th>
                      <th>Fee</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {doctors.map((d) => (
                      <tr key={d.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                            <img src={d.photo} alt="" style={{ width: 38, height: 38, borderRadius: 10, objectFit: 'cover' }} />
                            <div>
                              <strong>{d.name}</strong>
                              <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>{d.credentials}</div>
                            </div>
                          </div>
                        </td>
                        <td>{d.specialty}</td>
                        <td>৳{d.feeBdt}</td>
                        <td>
                          <span className={`status-tag ${d.availableToday ? 'status-confirmed' : 'status-completed'}`}>
                            {d.availableToday ? 'Today' : 'Scheduled'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.4rem' }}>
                            <button type="button" className="btn btn-soft btn-sm" onClick={() => setEditingDoc({ ...d })}>Edit</button>
                            <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDeleteDoctor(d)}>Remove</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ============ TAB 4: USERS DIRECTORY ============ */}
          {tab === 'users' && (
            <div className="form-stack" style={{ gap: '1rem' }}>
              <div className="filter-bar" style={{ marginBottom: 0 }}>
                <input
                  type="search"
                  placeholder="Search user name or email..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  style={{ minHeight: 42, padding: '0.5rem 0.9rem', borderRadius: 'var(--radius-pill)', border: '1px solid var(--border-strong)', maxWidth: 320, width: '100%' }}
                />
                <div className="toggle-filters">
                  {['all', 'parent', 'doctor', 'super_admin'].map((r) => (
                    <button key={r} type="button" className={`chip ${userRoleFilter === r ? 'is-active' : ''}`} onClick={() => setUserRoleFilter(r)}>
                      {r === 'all' ? 'All' : r.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Role</th>
                      <th>Joined</th>
                      <th>Last Active</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={4} style={{ textAlign: 'center', color: 'var(--ink-muted)', padding: '2rem' }}>
                          No users recorded yet. Users appear automatically after signing in.
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((u) => (
                        <tr key={u.id}>
                          <td>
                            <strong>{u.displayName || 'User'}</strong>
                            <div style={{ fontSize: '0.79rem', color: 'var(--ink-muted)' }}>{u.email || '—'}</div>
                          </td>
                          <td><span className="status-tag status-completed">{u.role}</span></td>
                          <td>{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}</td>
                          <td>{u.lastActiveAt ? new Date(u.lastActiveAt).toLocaleDateString() : '—'}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
