import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useSearchFilter } from '../context/SearchFilterContext';
import { defaultNav, defaultSiteSettings } from '../cmsData';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, doc, onSnapshot } from 'firebase/firestore';
import { AnnouncementBanner } from './AnnouncementBanner';
import { ThemeSwitcher } from './ThemeSwitcher';

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '');

const getHomeHashLink = (item: any) => {
  const raw = String(item?.link || '').trim();
  const safeRoutes = new Set(['/','/cart','/wishlist','/account','/admin','/orders']);

  // Keep valid app routes and external links untouched.
  if (raw.startsWith('http://') || raw.startsWith('https://')) {
    return raw;
  }

  if (raw.startsWith('/')) {
    if (safeRoutes.has(raw)) return raw;

    // Convert unknown internal paths like /earrings to category anchors.
    const maybeSlug = slugify(raw.replace(/^\//, ''));
    return maybeSlug ? `/#${maybeSlug}` : '/';
  }

  // Normalize category links to homepage hash sections.
  if (raw.startsWith('#')) {
    return `/#${slugify(raw.slice(1))}`;
  }

  const fallbackSlug = slugify(raw || String(item?.label || ''));
  return fallbackSlug ? `/#${fallbackSlug}` : '/';
};

const getLogoUrl = (settings: any) => settings?.logo || settings?.logoUrl || '';

export const Navbar: React.FC = () => {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [isScrolled, setIsScrolled] = useState(false);
  const [navItems, setNavItems] = useState(defaultNav);
  const [siteSettings, setSiteSettings] = useState(defaultSiteSettings);
  const { cartCount } = useCart();
  const { isAuthenticated, user, requireAuth } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { setSearchQuery } = useSearchFilter();
  const navigate = useNavigate();
  const canAccessAdmin = user?.role === 'admin' || user?.role === 'superAdmin';

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    
    const unsubNav = onSnapshot(collection(db, 'nav'), (snapshot) => {
      const navs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setNavItems(navs.length ? navs : defaultNav);
    }, (err) => {
      setNavItems(defaultNav);
      try { handleFirestoreError(err, OperationType.LIST, 'nav'); } catch (e) {}
    });
    
    const unsubSettings = onSnapshot(doc(db, 'settings', 'global'), (docSnap) => {
      if (docSnap.exists()) {
        setSiteSettings(docSnap.data() as any);
      }
    }, (err) => {
      setSiteSettings(defaultSiteSettings);
      try { handleFirestoreError(err, OperationType.GET, 'settings/global'); } catch (e) {}
    });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      unsubNav();
      unsubSettings();
    };
  }, []);

  const toggleDrawer = () => setIsDrawerOpen(!isDrawerOpen);
  const toggleSearch = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsSearchOpen(!isSearchOpen);
  };

  const handleAccountClick = (e: React.MouseEvent) => {
    e.preventDefault();
    navigate('/account');
  };

  const handleNavClick = (item: any) => {
    const resolved = getHomeHashLink(item);
    const slug = resolved.includes('#') ? resolved.split('#')[1] : '';
    console.log('Nav clicked slug:', slug || '(none)', 'resolvedLink:', resolved);
    setIsDrawerOpen(false);
  };

  return (
    <>
      <AnnouncementBanner />

      <header className={`header ${isScrolled ? 'scrolled' : ''}`}>
        <div className="header-inner">
          <button className="hamburger" onClick={toggleDrawer} aria-label="Menu">
            <span></span><span></span><span></span>
          </button>
          <div className="header-logo">
            <Link to="/">
              {getLogoUrl(siteSettings) ? (
                <img src={getLogoUrl(siteSettings)} alt={siteSettings.siteName} style={{ height: '40px', objectFit: 'contain' }} />
              ) : (
                siteSettings.siteName
              )}
            </Link>
          </div>
          <div className="header-icons">
            {canAccessAdmin && <Link to="/admin" aria-label="Admin Panel"><i className="fas fa-cog"></i></Link>}
            <ThemeSwitcher />
            <button onClick={toggleTheme} aria-label="Toggle Dark Mode">
              {isDark ? <i className="fas fa-sun"></i> : <i className="fas fa-moon"></i>}
            </button>
            <a href="#" onClick={toggleSearch} aria-label="Search"><i className="fas fa-search"></i></a>
            {isAuthenticated && (
              <button 
                onClick={() => navigate('/orders')} 
                aria-label="View Orders"
                style={{
                  background: 'var(--primary)',
                  color: 'var(--white)',
                  border: 'none',
                  padding: '8px 14px',
                  borderRadius: '20px',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: '600',
                  transition: '0.3s',
                  whiteSpace: 'nowrap'
                }}
                onMouseOver={(e) => e.currentTarget.style.opacity = '0.8'}
                onMouseOut={(e) => e.currentTarget.style.opacity = '1'}
              >
                <i className="fas fa-box" style={{ marginRight: '6px' }}></i>
                View Orders
              </button>
            )}
            <a href="#" onClick={handleAccountClick} aria-label="Account">
              {isAuthenticated ? <i className="fas fa-user-check" style={{ color: '#2ed573' }}></i> : <i className="fas fa-user"></i>}
            </a>
            <Link to="/wishlist" aria-label="Wishlist"><i className="far fa-heart"></i></Link>
            <a href="#" onClick={(e) => { e.preventDefault(); requireAuth(() => navigate('/cart')); }} aria-label="Cart" style={{ position: 'relative' }}>
              <i className="fas fa-shopping-bag"></i>
              <span className="cart-count">{cartCount}</span>
            </a>
          </div>
        </div>
        <div className={`search-bar-wrap ${isSearchOpen ? 'open' : ''}`} id="searchBar">
          <input
            type="search"
            className="search-input"
            placeholder="Search for earrings, necklaces, bracelets..."
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setSearchQuery(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setIsSearchOpen(false);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
          />
        </div>
      </header>

      <nav className="nav-bar">
        <div className="nav-inner">
          {navItems.map((item, idx) => (
            <div className="nav-item" key={idx}>
              <Link to={getHomeHashLink(item)} className="nav-link" onClick={() => handleNavClick(item)}>
                {item.label}
              </Link>
            </div>
          ))}
        </div>
      </nav>

      <div className={`drawer-overlay ${isDrawerOpen ? 'open' : ''}`} onClick={toggleDrawer}></div>
      <div className={`mobile-drawer ${isDrawerOpen ? 'open' : ''}`}>
        <div className="drawer-header">
          <span className="logo">{siteSettings.siteName}</span>
          <button className="drawer-close" onClick={toggleDrawer}><i className="fas fa-times"></i></button>
        </div>
        <nav className="drawer-nav">
          {navItems.map((item, idx) => (
            <Link to={getHomeHashLink(item)} key={idx} onClick={() => handleNavClick(item)}>
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
};
