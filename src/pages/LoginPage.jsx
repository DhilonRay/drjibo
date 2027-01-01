import React, { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, Stethoscope, ArrowRight, Smartphone } from 'lucide-react';
import { getStandaloneUrl, isEmbeddedFrame, signInWithGoogle } from '../lib/firebase.js';

function buildAppReturnUrl(idToken) {
  return `intent://auth-callback?id_token=${encodeURIComponent(idToken)}#Intent;scheme=drjibo;package=com.drjibo.app;end`;
}

export default function LoginPage({ user, siteContent, isFirebaseConfigured, onGoogleSignIn, onNavigate }) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [appAuthToken, setAppAuthToken] = useState('');
  const [showOpenLink, setShowOpenLink] = useState(() => isEmbeddedFrame());

  const isApkWebView =
    typeof window !== 'undefined' && window.location.hostname === 'appassets.androidplatform.net';
  const isAppAuthHandoff =
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('app_auth') === '1';

  useEffect(() => {
    if (user && isAppAuthHandoff && !appAuthToken) {
      setStatusMsg('Tap "Continue with Google" below once to link this account back to the Dr. Jibo app.');
    }
  }, [user, isAppAuthHandoff, appAuthToken]);

  const handleSignIn = async () => {
    setErrorMsg('');
    setStatusMsg('');

    // Inside standalone Android APK: always open reliable drjibo.vercel.app in Chrome
    if (isApkWebView) {
      setStatusMsg('Opening Google Sign-In via drjibo.vercel.app…');
      window.location.href = 'https://drjibo.vercel.app/login?app_auth=1&ext=1';
      return;
    }

    setLoading(true);
    try {
      if (isAppAuthHandoff) {
        const res = await signInWithGoogle({ returnIdToken: true });
        if (res?.idToken) {
          setAppAuthToken(res.idToken);
          setStatusMsg('Signed in! Tap "Return to Dr. Jibo App" below if it doesn’t open automatically.');
          // Auto-attempt Chrome intent return (button below guarantees fresh user gesture)
          setTimeout(() => {
            window.location.href = buildAppReturnUrl(res.idToken);
          }, 150);
          return;
        }
        setErrorMsg('Could not get Google sign-in token. Please tap Continue with Google again.');
        return;
      }

      await onGoogleSignIn('parent');
      onNavigate('appointments');
    } catch (err) {
      const code = err?.code || '';
      if (code === 'app/firebase-not-configured' || err?.message === 'FIREBASE_NOT_CONFIGURED') {
        setErrorMsg(
          'Online sign-in is awaiting project configuration. Once your cloud sign-in settings are added, parents can sign in with one tap using Google.'
        );
      } else if (
        code === 'auth/popup-blocked' ||
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        code === 'auth/unauthorized-domain'
      ) {
        setShowOpenLink(true);
        setErrorMsg('Please allow popups or open Dr. Jibo in a full browser tab to complete Google sign-in.');
      } else {
        setErrorMsg(err?.message || 'Sign-in could not be completed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="login-shell">
      <div className="login-visual">
        <img
          src="/images/telehealth-login.jpg"
          alt="A smiling mother holding her toddler during a friendly online video consultation with a pediatrician on a tablet"
          loading="lazy"
          decoding="async"
        />
        <div className="login-visual-overlay">
          <h2>Calm, trusted pediatric care from your living room</h2>
          <p>
            Save your children’s health profiles, keep every doctor booking in one timeline, and join secure online
            video visits whenever you need reassurance.
          </p>
        </div>
      </div>

      <div className="login-panel">
        <div className="login-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            {siteContent?.logoUrl ? (
              <img
                src={siteContent.logoUrl}
                alt="Dr. Jibo"
                style={{ maxHeight: 40, maxWidth: 165, width: 'auto', objectFit: 'contain', borderRadius: 6 }}
              />
            ) : (
              <>
                <span className="brand-mark" aria-hidden="true">
                  <Stethoscope size={20} />
                </span>
                <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 700 }}>
                  Dr. Jibo
                </span>
              </>
            )}
          </div>

          <div>
            <h1>{user && !isAppAuthHandoff ? 'You’re signed in' : 'Parent sign in / sign up'}</h1>
            <p style={{ color: 'var(--ink-secondary)', marginTop: '0.35rem', fontSize: '0.94rem' }}>
              {user && !isAppAuthHandoff
                ? `Signed in as ${user.displayName || user.email}.`
                : isAppAuthHandoff
                  ? 'Confirm your Google account below to sign right into the Dr. Jibo Android app.'
                  : 'Sign in quickly with your Google account to manage appointments and child profiles.'}
            </p>
          </div>

          {appAuthToken ? (
            <div className="form-stack">
              <div className="notice-banner notice-success" role="status">
                <CheckCircle2 size={18} style={{ flexShrink: 0 }} aria-hidden="true" />
                <span>Google account verified! Tap below to open the app signed in.</span>
              </div>
              <a href={buildAppReturnUrl(appAuthToken)} className="btn btn-primary btn-lg">
                <Smartphone size={18} aria-hidden="true" />
                <span>Return to Dr. Jibo App</span>
              </a>
              <a
                href={`drjibo://auth-callback?id_token=${encodeURIComponent(appAuthToken)}`}
                className="btn btn-ghost btn-sm"
              >
                Alternate link (if app didn’t open)
              </a>
            </div>
          ) : user && !isAppAuthHandoff ? (
            <button type="button" className="btn btn-primary btn-lg" onClick={() => onNavigate('appointments')}>
              Go to My Visits
            </button>
          ) : (
            <>
              <button
                type="button"
                className="google-btn"
                onClick={handleSignIn}
                disabled={loading}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
                  <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
                </svg>
                <span>{loading ? 'Signing in...' : 'Continue with Google'}</span>
              </button>

              {statusMsg && (
                <div className="notice-banner notice-info" role="status" style={{ fontSize: '0.86rem' }}>
                  {statusMsg}
                </div>
              )}

              {!isFirebaseConfigured && (
                <div className="notice-banner notice-warn" style={{ fontSize: '0.84rem' }}>
                  Preview mode active: connect your Firebase environment settings to turn on live parent sign-in and
                  cloud syncing.
                </div>
              )}

              {errorMsg && (
                <div className="notice-banner notice-urgent" role="alert" style={{ fontSize: '0.85rem' }}>
                  {errorMsg}
                </div>
              )}

              {showOpenLink && !isApkWebView && isFirebaseConfigured && (
                <a
                  href={getStandaloneUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary"
                >
                  <ExternalLink size={16} aria-hidden="true" />
                  <span>Open in Browser to Sign In</span>
                </a>
              )}
            </>
          )}

          <ul className="login-benefits">
            <li><CheckCircle2 size={16} color="#217A4D" aria-hidden="true" /> One-tap appointment booking & reminders</li>
            <li><CheckCircle2 size={16} color="#217A4D" aria-hidden="true" /> Saved child ages, blood groups, and allergy notes</li>
            <li><CheckCircle2 size={16} color="#217A4D" aria-hidden="true" /> Private AI helper chat history across visits</li>
          </ul>

          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.88rem' }}>
            <span style={{ color: 'var(--ink-secondary)' }}>Are you a pediatrician?</span>
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={() => onNavigate('doctor-signup')}
            >
              Doctor Sign Up <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
