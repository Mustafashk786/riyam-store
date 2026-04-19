import React from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { Toaster } from 'sonner';

import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import { ThemeProvider } from './context/ThemeContext';
import { OffersProvider } from './context/OffersContext';
import { SearchFilterProvider } from './context/SearchFilterContext';

import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { WhatsAppButton } from './components/WhatsAppButton';

import { Home } from './pages/Home';
import { Cart } from './pages/Cart';
import { Wishlist } from './pages/Wishlist';
import { Account } from './pages/Account';
import { Admin } from './pages/Admin';
import { OrderHistory } from './pages/OrderHistory';
import { AuthModal } from './components/AuthModal';

// Scroll to top on route change
const ScrollToTop = () => {
  const { pathname, hash } = useLocation();
  React.useEffect(() => {
    if (hash) {
      setTimeout(() => {
        const element = document.querySelector(hash);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);
  return null;
};

const AppContent = () => {
  const location = useLocation();
  const isAccountPage = location.pathname === '/account';

  return (
    <>
      {!isAccountPage && <Navbar />}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/wishlist" element={<Wishlist />} />
        <Route path="/account" element={<Account />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/orders" element={<OrderHistory />} />
      </Routes>
      {!isAccountPage && <Footer />}
      <WhatsAppButton />
    </>
  );
};

export default function App() {
  return (
    <SearchFilterProvider>
      <ThemeProvider>
        <OffersProvider>
          <AuthProvider>
            <CartProvider>
              <WishlistProvider>
                <Router>
                  <ScrollToTop />
                  <AppContent />
                  <Toaster position="bottom-center" richColors />
                  <AuthModal />
                </Router>
              </WishlistProvider>
            </CartProvider>
          </AuthProvider>
        </OffersProvider>
      </ThemeProvider>
    </SearchFilterProvider>
  );
}
