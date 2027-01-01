import React, { Suspense, lazy, useEffect, useState } from 'react';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import BottomNav from './components/BottomNav.jsx';
import BookingDialog from './components/BookingDialog.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import HomePage from './pages/HomePage.jsx';

const DoctorsPage = lazy(() => import('./pages/DoctorsPage.jsx'));
const CallPage = lazy(() => import('./pages/CallPage.jsx'));
const AssistantPage = lazy(() => import('./pages/AssistantPage.jsx'));
const AppointmentsPage = lazy(() => import('./pages/AppointmentsPage.jsx'));
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'));
const DoctorSignupPage = lazy(() => import('./pages/DoctorSignupPage.jsx'));
const AdminPage = lazy(() => import('./pages/AdminPage.jsx'));
import { DOCTORS } from './data/doctors.js';
import { DEFAULT_SITE_CONTENT } from './data/siteContent.js';
import {
  auth,
  isFirebaseConfigured,
  isSuperAdminUser,
  onAuthStateChanged,
  signInWithGoogle,
  signInWithGoogleIdToken,
  logoutUser,
  syncUserAccount,
  subscribeSiteContent,
  subscribeDoctors,
  subscribeAppointments,
  createAppointment,
  updateAppointmentStatus,
  subscribeChildren,
  addChildProfile,
  removeChildProfile,
  saveAiMessage,
  loadAiMessages,
  logCallSession,
} from './lib/firebase.js';

const VALID_PAGES = new Set([
  'home',
  'doctors',
  'assistant',
  'call',
  'appointments',
  'login',
  'doctor-signup',
  'admin',
]);

const PAGE_SEO = {
  home: {
    title: 'Dr. Jibo (drjibo) — Kids’ Doctors, Video Visits & AI Child Health Helper',
    desc: 'Dr. Jibo (drjibo.com) connects parents with trusted pediatricians for online video consultations, fast appointment booking, and AI-guided child health support.',
  },
  doctors: {
    title: 'Find Pediatricians & Kids’ Specialists — Dr. Jibo',
    desc: 'Browse verified pediatricians on Dr. Jibo by newborn care, asthma, nutrition, skin allergies, and child development.',
  },
  assistant: {
    title: 'Jibo AI Pediatric Helper — Child Health Questions & Triage | Dr. Jibo',
    desc: 'Ask gentle everyday questions about kids’ fevers, coughs, rashes, sleep, and vaccines and get matched with the right pediatrician.',
  },
  call: {
    title: 'Online Pediatric Video Consultation Room — Dr. Jibo',
    desc: 'Connect face-to-face with a trusted kids’ doctor from home over Dr. Jibo’s calm telehealth video consultation room.',
  },
  appointments: {
    title: 'My Visits & Child Health Profiles — Dr. Jibo',
    desc: 'Manage your child’s booked pediatrician appointments, video call links, allergies, and visit history on Dr. Jibo.',
  },
  login: {
    title: 'Parent Sign In & Sign Up — Dr. Jibo',
    desc: 'Sign in to Dr. Jibo to book pediatric consultations and manage your family’s health records.',
  },
  'doctor-signup': {
    title: 'Doctor Sign Up & Pediatrician Portal — Dr. Jibo',
    desc: 'Are you a pediatrician? Register on Dr. Jibo with your BMDC number to offer online video consultations for kids.',
  },
  admin: {
    title: 'Super Admin Console — Dr. Jibo',
    desc: 'Manage Dr. Jibo website content, pediatricians, doctor applications, users, and monthly analytics.',
  },
};

function readInitialPage() {
  const path = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (VALID_PAGES.has(path)) return path;
  const hash = window.location.hash.replace(/^#/, '').toLowerCase();
  if (VALID_PAGES.has(hash)) return hash;
  return 'home';
}

function readLocal(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [page, setPage] = useState(readInitialPage);
  const [user, setUser] = useState(null);
  const [siteContent, setSiteContent] = useState(() =>
    !isFirebaseConfigured ? readLocal('drjibo_cms', DEFAULT_SITE_CONTENT) : DEFAULT_SITE_CONTENT
  );
  const [doctors, setDoctors] = useState(() =>
    !isFirebaseConfigured ? readLocal('drjibo_doctors', DOCTORS) : DOCTORS
  );
  const [appointments, setAppointments] = useState(() =>
    !isFirebaseConfigured ? readLocal('drjibo_appointments', []) : []
  );
  const [childrenProfiles, setChildrenProfiles] = useState(() =>
    !isFirebaseConfigured ? readLocal('drjibo_children', []) : []
  );
  const [aiHistory, setAiHistory] = useState([]);

  useEffect(() => {
    if (isFirebaseConfigured) return;
    try {
      window.localStorage.setItem('drjibo_cms', JSON.stringify(siteContent));
      window.localStorage.setItem('drjibo_doctors', JSON.stringify(doctors));
      window.localStorage.setItem('drjibo_appointments', JSON.stringify(appointments));
      window.localStorage.setItem('drjibo_children', JSON.stringify(childrenProfiles));
    } catch {
      // ignore quota errors
    }
  }, [siteContent, doctors, appointments, childrenProfiles]);

  const [bookingDoctor, setBookingDoctor] = useState(null);
  const [bookingVisitType, setBookingVisitType] = useState('video');
  const [bookingOpen, setBookingOpen] = useState(false);

  const [callDoctor, setCallDoctor] = useState(DOCTORS[0]);
  const [activeAppointment, setActiveAppointment] = useState(null);
  const [pendingAiPrompt, setPendingAiPrompt] = useState('');
  const [authNotice, setAuthNotice] = useState(null);

  const isSuperAdmin = isSuperAdminUser(user);

  // Dynamic route-level SEO tags
  useEffect(() => {
    const meta = PAGE_SEO[page] || PAGE_SEO.home;
    document.title = meta.title;
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute('content', meta.desc);
    const canonEl = document.querySelector('link[rel="canonical"]');
    const url = page === 'home' ? 'https://drjibo.com/' : `https://drjibo.com/${page}`;
    if (canonEl) canonEl.setAttribute('href', url);
  }, [page]);

  useEffect(() => {
    const onPop = () => setPage(readInitialPage());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Public CMS content & doctors subscriptions
  useEffect(() => {
    if (!isFirebaseConfigured) return undefined;
    const unsubCms = subscribeSiteContent((data) => {
      if (data) setSiteContent({ ...DEFAULT_SITE_CONTENT, ...data });
    });
    const unsubDocs = subscribeDoctors((docs) => {
      if (docs.length > 0) setDoctors(docs);
    });
    return () => {
      unsubCms();
      unsubDocs();
    };
  }, []);

  // Handle Google Sign-In ID token returned from Chrome via intent:// / drjibo://auth-callback
  useEffect(() => {
    window.__drjiboCompleteGoogleSignIn = (idToken) => {
      if (!idToken) return 'empty';
      setAuthNotice({ type: 'info', message: 'Finishing Google sign-in inside the app…' });
      (async () => {
        try {
          const signedIn = await signInWithGoogleIdToken(idToken);
          if (signedIn) {
            await syncUserAccount(signedIn);
            setAuthNotice({
              type: 'success',
              message: `Signed in as ${signedIn.displayName || signedIn.email}.`,
            });
            setPage('appointments');
            window.setTimeout(() => setAuthNotice(null), 4500);
          } else {
            setAuthNotice({
              type: 'error',
              message: 'Could not complete sign-in. Please tap Continue with Google again.',
            });
          }
        } catch (err) {
          console.error('App sign-in completion failed:', err);
          setAuthNotice({
            type: 'error',
            message: `Sign-in failed inside the app: ${err?.message || 'please try again.'}`,
          });
        }
      })();
      return 'ok';
    };
    return () => {
      delete window.__drjiboCompleteGoogleSignIn;
    };
  }, []);

  // Auth & private owner-scoped subscriptions
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) return undefined;

    let unsubAppts = () => {};
    let unsubKids = () => {};

    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      unsubAppts();
      unsubKids();
      setUser(currentUser);

      if (currentUser) {
        syncUserAccount(currentUser);
        unsubAppts = subscribeAppointments(currentUser.uid, setAppointments, () => {});
        unsubKids = subscribeChildren(currentUser.uid, setChildrenProfiles, () => {});
        loadAiMessages(currentUser.uid)
          .then((msgs) => setAiHistory(msgs))
          .catch(() => {});
      } else {
        setAppointments([]);
        setChildrenProfiles([]);
        setAiHistory([]);
      }
    });

    return () => {
      unsubAuth();
      unsubAppts();
      unsubKids();
    };
  }, []);

  const navigate = (nextPage) => {
    const target = VALID_PAGES.has(nextPage) ? nextPage : 'home';
    setPage(target);
    const urlPath = target === 'home' ? '/' : `/${target}`;
    if (window.location.pathname !== urlPath) {
      window.history.pushState({}, '', urlPath);
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleSignInWithRole = async () => {
    const signedIn = await signInWithGoogle();
    if (signedIn) {
      await syncUserAccount(signedIn);
    }
    return signedIn;
  };

  const handleOpenBooking = (doctor, visitType = 'video') => {
    setBookingDoctor(doctor);
    setBookingVisitType(visitType);
    setBookingOpen(true);
  };

  const handleGoToCall = (doctor, appointment = null) => {
    setCallDoctor(doctor || doctors[0] || DOCTORS[0]);
    setActiveAppointment(appointment);
    navigate('call');
  };

  const handleAskAiPrompt = (prompt) => {
    setPendingAiPrompt(prompt);
    navigate('assistant');
  };

  const handleConfirmBooking = async (booking) => {
    if (!isFirebaseConfigured) {
      const localRecord = {
        ...booking,
        id: `preview-${Date.now()}`,
        status: 'confirmed',
        createdAt: new Date().toISOString(),
      };
      setAppointments((prev) => [localRecord, ...prev]);
      return localRecord;
    }

    if (!auth.currentUser) {
      const signedIn = await handleSignInWithRole('parent');
      if (!signedIn) {
        throw new Error('Please sign in to save your booking.');
      }
    }

    const id = await createAppointment(booking);
    return { ...booking, id, status: 'confirmed' };
  };

  const handleCancelAppointment = async (id) => {
    if (!isFirebaseConfigured || !auth?.currentUser) {
      setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status: 'cancelled' } : a)));
      return;
    }
    await updateAppointmentStatus(id, 'cancelled');
  };

  const handleAddChild = async (child) => {
    if (!isFirebaseConfigured) {
      setChildrenProfiles((prev) => [...prev, { ...child, id: `child-${Date.now()}` }]);
      return;
    }
    if (!auth.currentUser) {
      await handleSignInWithRole('parent');
    }
    await addChildProfile(child);
  };

  const handleRemoveChild = async (id) => {
    if (!isFirebaseConfigured || !auth?.currentUser) {
      setChildrenProfiles((prev) => prev.filter((c) => c.id !== id));
      return;
    }
    await removeChildProfile(id);
  };

  const handleSaveAiMessage = (payload) => {
    if (isFirebaseConfigured && auth?.currentUser) {
      saveAiMessage(payload).catch(() => {});
    }
  };

  const handleLogCall = (payload) => {
    if (isFirebaseConfigured && auth?.currentUser) {
      return logCallSession(payload).catch(() => {});
    }
    return Promise.resolve();
  };

  const handleSignOut = async () => {
    await logoutUser();
    navigate('home');
  };

  return (
    <div className="app-shell">
      {siteContent?.announcementEnabled && siteContent?.announcementText && (
        <div className="announcement-bar" role="status">
          {siteContent.announcementText}
        </div>
      )}

      <Header
        currentPage={page}
        onNavigate={navigate}
        user={user}
        isSuperAdmin={isSuperAdmin}
        siteContent={siteContent}
        onSignOut={handleSignOut}
      />

      <main className="app-main">
        {authNotice && (
          <div className="container" style={{ paddingTop: '0.75rem' }}>
            <div
              className={`notice-banner ${
                authNotice.type === 'error'
                  ? 'notice-urgent'
                  : authNotice.type === 'success'
                    ? 'notice-success'
                    : 'notice-info'
              }`}
              role={authNotice.type === 'error' ? 'alert' : 'status'}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', fontSize: '0.88rem' }}
            >
              <span>{authNotice.message}</span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setAuthNotice(null)}
                aria-label="Dismiss notification"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}
        <ErrorBoundary>
        <Suspense fallback={<div className="route-fallback">Loading Dr. Jibo…</div>}>
          {page === 'home' && (
            <HomePage
              siteContent={siteContent}
              doctors={doctors}
              onNavigate={navigate}
              onBook={handleOpenBooking}
              onVideoCall={handleGoToCall}
              onAskAiPrompt={handleAskAiPrompt}
            />
          )}

          {page === 'doctors' && (
            <DoctorsPage doctors={doctors} onBook={handleOpenBooking} onVideoCall={handleGoToCall} />
          )}

          {page === 'assistant' && (
            <AssistantPage
              pendingPrompt={pendingAiPrompt}
              onClearPendingPrompt={() => setPendingAiPrompt('')}
              onBook={handleOpenBooking}
              onVideoCall={handleGoToCall}
              onSaveMessage={handleSaveAiMessage}
              initialMessages={aiHistory}
            />
          )}

          {page === 'call' && (
            <CallPage
              selectedDoctor={callDoctor}
              activeAppointment={activeAppointment}
              onBook={handleOpenBooking}
              onEndCallLog={handleLogCall}
            />
          )}

          {page === 'appointments' && (
            <AppointmentsPage
              user={user}
              isFirebaseConfigured={isFirebaseConfigured}
              doctors={doctors}
              appointments={appointments}
              childrenProfiles={childrenProfiles}
              onCancelAppointment={handleCancelAppointment}
              onAddChild={handleAddChild}
              onRemoveChild={handleRemoveChild}
              onJoinVideo={handleGoToCall}
              onNavigate={navigate}
            />
          )}

          {page === 'login' && (
            <LoginPage
              user={user}
              siteContent={siteContent}
              isFirebaseConfigured={isFirebaseConfigured}
              onGoogleSignIn={handleSignInWithRole}
              onNavigate={navigate}
            />
          )}

          {page === 'doctor-signup' && (
            <DoctorSignupPage
              user={user}
              siteContent={siteContent}
              isFirebaseConfigured={isFirebaseConfigured}
              onGoogleSignIn={handleSignInWithRole}
              onNavigate={navigate}
            />
          )}

          {page === 'admin' && (
            <AdminPage
              user={user}
              isSuperAdmin={isSuperAdmin}
              isFirebaseConfigured={isFirebaseConfigured}
              siteContent={siteContent}
              doctors={doctors}
              onSiteContentUpdated={setSiteContent}
              onDoctorsUpdated={setDoctors}
              onNavigate={navigate}
              onGoogleSignIn={() => handleSignInWithRole('parent')}
            />
          )}
        </Suspense>
        </ErrorBoundary>
      </main>

      {page !== 'login' && page !== 'doctor-signup' && (
        <Footer onNavigate={navigate} siteContent={siteContent} />
      )}

      <BottomNav currentPage={page} onNavigate={navigate} />

      <BookingDialog
        open={bookingOpen}
        doctor={bookingDoctor}
        initialVisitType={bookingVisitType}
        childrenProfiles={childrenProfiles}
        user={user}
        isFirebaseConfigured={isFirebaseConfigured}
        onClose={() => setBookingOpen(false)}
        onConfirm={handleConfirmBooking}
        onGoToCall={handleGoToCall}
        onGoToLogin={() => navigate('login')}
      />
    </div>
  );
}
