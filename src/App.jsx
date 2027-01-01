import React, { useEffect, useState } from 'react';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import BookingDialog from './components/BookingDialog.jsx';
import HomePage from './pages/HomePage.jsx';
import DoctorsPage from './pages/DoctorsPage.jsx';
import CallPage from './pages/CallPage.jsx';
import AssistantPage from './pages/AssistantPage.jsx';
import AppointmentsPage from './pages/AppointmentsPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import { DOCTORS } from './data/doctors.js';
import {
  auth,
  isFirebaseConfigured,
  onAuthStateChanged,
  signInWithGoogle,
  logoutUser,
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

const VALID_PAGES = new Set(['home', 'doctors', 'assistant', 'call', 'appointments', 'login']);

function readInitialPage() {
  const path = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (VALID_PAGES.has(path)) return path;
  const hash = window.location.hash.replace(/^#/, '').toLowerCase();
  if (VALID_PAGES.has(hash)) return hash;
  return 'home';
}

export default function App() {
  const [page, setPage] = useState(readInitialPage);
  const [user, setUser] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [childrenProfiles, setChildrenProfiles] = useState([]);
  const [aiHistory, setAiHistory] = useState([]);

  const [bookingDoctor, setBookingDoctor] = useState(null);
  const [bookingVisitType, setBookingVisitType] = useState('video');
  const [bookingOpen, setBookingOpen] = useState(false);

  const [callDoctor, setCallDoctor] = useState(DOCTORS[0]);
  const [activeAppointment, setActiveAppointment] = useState(null);
  const [pendingAiPrompt, setPendingAiPrompt] = useState('');

  useEffect(() => {
    const onPop = () => setPage(readInitialPage());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) return undefined;

    let unsubAppts = () => {};
    let unsubKids = () => {};

    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      unsubAppts();
      unsubKids();
      setUser(currentUser);

      if (currentUser) {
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

  const handleOpenBooking = (doctor, visitType = 'video') => {
    setBookingDoctor(doctor);
    setBookingVisitType(visitType);
    setBookingOpen(true);
  };

  const handleGoToCall = (doctor, appointment = null) => {
    setCallDoctor(doctor || DOCTORS[0]);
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
      const signedIn = await signInWithGoogle();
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
      await signInWithGoogle();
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
      <Header currentPage={page} onNavigate={navigate} user={user} onSignOut={handleSignOut} />

      <main className="app-main">
        {page === 'home' && (
          <HomePage
            onNavigate={navigate}
            onBook={handleOpenBooking}
            onVideoCall={handleGoToCall}
            onAskAiPrompt={handleAskAiPrompt}
          />
        )}

        {page === 'doctors' && (
          <DoctorsPage onBook={handleOpenBooking} onVideoCall={handleGoToCall} />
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
            isFirebaseConfigured={isFirebaseConfigured}
            onGoogleSignIn={signInWithGoogle}
            onNavigate={navigate}
          />
        )}
      </main>

      {page !== 'login' && <Footer onNavigate={navigate} />}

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
