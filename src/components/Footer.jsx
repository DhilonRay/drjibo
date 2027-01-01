import React from 'react';
import { Stethoscope, PhoneCall } from 'lucide-react';
import { DEFAULT_SITE_CONTENT } from '../data/siteContent.js';

export default function Footer({ onNavigate, siteContent }) {
  const content = { ...DEFAULT_SITE_CONTENT, ...(siteContent || {}) };

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-emergency" role="note">
          <PhoneCall size={16} style={{ verticalAlign: '-3px', marginRight: '0.45rem' }} aria-hidden="true" />
          <strong>Emergency Notice:</strong> {content.emergencyText}
        </div>

        <div className="footer-grid">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.8rem' }}>
              {content.logoUrl ? (
                <img
                  src={content.logoUrl}
                  alt="Dr. Jibo"
                  style={{ maxHeight: 40, maxWidth: 170, width: 'auto', objectFit: 'contain', borderRadius: 6, background: '#fff', padding: '0.2rem 0.4rem' }}
                />
              ) : (
                <>
                  <span className="brand-mark" aria-hidden="true">
                    <Stethoscope size={20} />
                  </span>
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.28rem', fontWeight: 700, color: '#fff' }}>
                    Dr. Jibo
                  </span>
                </>
              )}
            </div>
            <p style={{ maxWidth: '38ch', fontSize: '0.92rem', color: 'rgba(247, 251, 250, 0.78)' }}>
              Warm, dependable pediatric healthcare built for busy parents. Book trusted kids’ doctors, connect over
              video from home, and get gentle everyday health guidance anytime.
            </p>
          </div>

          <div>
            <h3>Explore</h3>
            <ul className="footer-links">
              <li><button type="button" onClick={() => onNavigate('doctors')}>Find a Pediatrician</button></li>
              <li><button type="button" onClick={() => onNavigate('call')}>Online Video Visit</button></li>
              <li><button type="button" onClick={() => onNavigate('assistant')}>AI Pediatric Helper</button></li>
              <li><button type="button" onClick={() => onNavigate('doctor-signup')}>Join as a Doctor</button></li>
              <li><button type="button" onClick={() => onNavigate('appointments')}>My Visits & Kids</button></li>
              <li><a href="/downloads/drjibo.apk" download="drjibo.apk" style={{ color: '#A7E8E5', fontWeight: 600 }}>Download Android App (APK)</a></li>
            </ul>
          </div>

          <div>
            <h3>Parent Care</h3>
            <ul className="footer-links">
              <li><button type="button" onClick={() => onNavigate('login')}>Parent Sign In</button></li>
              <li><span style={{ color: 'rgba(247, 251, 250, 0.72)' }}>Support: {content.supportEmail}</span></li>
              <li><span style={{ color: 'rgba(247, 251, 250, 0.72)' }}>Hours: {content.supportHours}</span></li>
              <li><span style={{ color: 'rgba(247, 251, 250, 0.72)' }}>{content.supportLocation}</span></li>
              <li><button type="button" onClick={() => onNavigate('admin')}>Admin Console</button></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© 2027 Dr. Jibo Pediatric Care. All rights reserved.</span>
          <span>General AI information does not replace an in-person medical diagnosis.</span>
        </div>
      </div>
    </footer>
  );
}
