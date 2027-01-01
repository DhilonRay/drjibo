import React from 'react';
import { Home, Stethoscope, Sparkles, Video, CalendarCheck } from 'lucide-react';

const ITEMS = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'doctors', label: 'Doctors', Icon: Stethoscope },
  { id: 'assistant', label: 'AI Helper', Icon: Sparkles },
  { id: 'call', label: 'Call', Icon: Video },
  { id: 'appointments', label: 'Visits', Icon: CalendarCheck },
];

export default function BottomNav({ currentPage, onNavigate }) {
  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
      {ITEMS.map(({ id, label, Icon }) => {
        const active = currentPage === id;
        return (
          <button
            key={id}
            type="button"
            className={`bottom-nav-item ${active ? 'is-active' : ''}`}
            aria-current={active ? 'page' : undefined}
            onClick={() => onNavigate(id)}
          >
            <span className="bottom-nav-icon" aria-hidden="true">
              <Icon size={20} strokeWidth={active ? 2.4 : 2} />
            </span>
            <span className="bottom-nav-label">{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
