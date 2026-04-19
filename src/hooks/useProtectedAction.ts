import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Hook to protect actions that require authentication.
 * Saves the current route as intended route and shows auth modal if not authenticated.
 * After login, user will be redirected to the intended route.
 * 
 * Usage:
 * const protectAction = useProtectedAction();
 * const handleAddToCart = () => {
 *   protectAction(() => {
 *     // Your protected action here
 *     addToCart(product);
 *   });
 * };
 */
export const useProtectedAction = () => {
  const navigate = useNavigate();
  const { isAuthenticated, setIntendedRoute, setShowAuthModal, getIntendedRoute } = useAuth();

  const protectAction = (action: () => void, redirectTo?: string) => {
    if (isAuthenticated) {
      // Already authenticated, just run the action
      action();
    } else {
      // Not authenticated, save intended route and show auth modal
      const targetRoute = redirectTo || window.location.pathname;
      setIntendedRoute(targetRoute);
      setShowAuthModal(true);
    }
  };

  return protectAction;
};
