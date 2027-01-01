import React, { useEffect, useRef } from 'react';
import { Menu, Stethoscope, Video, Sparkles, CalendarCheck, LogIn, LogOut, ShieldCheck } from 'lucide-react';

const BASE_NAV_ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'doctors', label: 'Doctors' },
  { id: 'assistant', label: 'AI Helper' },
  { id: 'call', label: 'Video Call' },
  { id: 'appointments', label: 'My Visits' },
];

export default function Header({ currentPage, onNavigate, user, isSuperAdmin, siteContent, onSignOut }) {
  const headerRef = useRef(null);
  const innerRef = useRef(null);
  const menuRef = useRef(null);

  const navItems = isSuperAdmin
    ? [...BASE_NAV_ITEMS, { id: 'admin', label: 'Admin' }]
    : BASE_NAV_ITEMS;

  useEffect(() => {
    const header = headerRef.current;
    const inner = innerRef.current;
    const menu = menuRef.current;
    if (!header || !inner || !menu) return;

    let lastWidth = 0;

    const measure = () => {
      const currentWidth = header.clientWidth;
      const isCurrentlyWide = header.classList.contains('is-wide');

      if (!isCurrentlyWide && currentWidth <= lastWidth && lastWidth > 0) {
        return;
      }
      lastWidth = currentWidth;

      const wasOpen = menu.matches?.(':popover-open') ?? false;
      header.classList.add('is-measuring');
      header.classList.add('is-wide');
      menu.removeAttribute('popover');

      const fits = inner.scrollWidth <= inner.clientWidth + 2;

      if (!fits) {
        header.classList.remove('is-wide');
        menu.setAttribute('popover', 'auto');
        if (wasOpen && typeof menu.showPopover === 'function') {
          try {
            menu.showPopover();
          } catch {
            // ignore
          }
        }
      }

      requestAnimationFrame(() => {
        header.classList.remove('is-measuring');
      });
    };

    measure();
    const ro = new ResizeObserver(() => measure());
    ro.observe(header);
    ro.observe(menu);
    document.fonts?.ready?.then(measure);

    return () => ro.disconnect();
  }, [user, isSuperAdmin]);

  const handleNavClick = (pageId) => {
    onNavigate(pageId);
    const menu = menuRef.current;
    if (menu && menu.hasAttribute('popover') && typeof menu.hidePopover === 'function') {
      try {
        menu.hidePopover();
      } catch {
        // ignore
      }
    }
  };

  const renderIcon = (id) => {
    switch (id) {
      case 'assistant':
        return <Sparkles size={15} aria-hidden="true" />;
      case 'call':
        return <Video size={15} aria-hidden="true" />;
      case 'appointments':
        return <CalendarCheck size={15} aria-hidden="true" />;
      case 'admin':
        return <ShieldCheck size={15} aria-hidden="true" />;
      default:
        return null;
    }
  };

  return (
    <header ref={headerRef} className="site-header">
      <div ref={innerRef} className="container header-inner">
        <a
          className="brand-link"
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('home');
          }}
        >
          {siteContent?.logoUrl ? (
            <img
              src={siteContent.logoUrl}
              alt="Dr. Jibo"
              style={{ maxHeight: 40, maxWidth: 165, width: 'auto', objectFit: 'contain', borderRadius: 6 }}
            />
          ) : (
            <>
              <span className="brand-mark" aria-hidden="true">
                <Stethoscope size={21} />
              </span>
              <span>
                Dr. Jibo
                <span className="brand-text-sub">Kids Care</span>
              </span>
            </>
          )}
        </a>

        <nav className="site-nav" aria-label="Primary">
          <button
            className="menu-button"
            type="button"
            popoverTarget="site-menu"
            popoverTargetAction="toggle"
            aria-controls="site-menu"
          >
            <Menu size={18} aria-hidden="true" />
            <span>Menu</span>
          </button>

          <ul id="site-menu" ref={menuRef} className="site-menu" popover="auto">
            {navItems.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className="nav-link"
                  aria-current={currentPage === item.id ? 'page' : undefined}
                  onClick={() => handleNavClick(item.id)}
                >
                  {renderIcon(item.id)}
                  <span>{item.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="header-actions">
          {user ? (
            <>
              <button
                type="button"
                className="user-chip"
                onClick={() => handleNavClick('appointments')}
                title={user.email || 'Account'}
              >
                {user.photoURL ? (
                  <img className="user-avatar" src={user.photoURL} alt="" />
                ) : (
                  <span className="user-avatar" aria-hidden="true">
                    {(user.displayName || user.email || 'P').slice(0, 1).toUpperCase()}
                  </span>
                )}
                <span className="hide-mobile">{(user.displayName || 'Parent').split(' ')[0]}</span>
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={onSignOut}
                aria-label="Sign out"
              >
                <LogOut size={16} aria-hidden="true" />
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => handleNavClick('login')}
            >
              <LogIn size={16} aria-hidden="true" />
              <span>Sign in</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
