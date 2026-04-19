import React, { createContext, useContext, useState, useEffect } from 'react';
import { toast } from 'sonner';
import { auth, db } from '../firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  updateProfile, 
  signOut, 
  sendEmailVerification,
  sendPasswordResetEmail,
  User as FirebaseUser 
} from 'firebase/auth';

const getAuthErrorMessage = (error: any) => {
  if (!error || !error.code) return error?.message || 'Authentication failed';
  switch (error.code) {
    case 'auth/operation-not-allowed':
      return 'Email/password authentication is not enabled in Firebase project settings.';
    case 'auth/invalid-email':
      return 'The email address is improperly formatted.';
    case 'auth/user-disabled':
      return 'This user account has been disabled.';
    case 'auth/user-not-found':
    case 'auth/invalid-login-credentials':
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
      return 'Invalid email or password.';
    case 'auth/email-already-in-use':
      return 'An account already exists with this email.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection.';
    default:
      return error.message || 'Authentication failed';
  }
};

export type UserRole = 'superAdmin' | 'admin' | 'editor' | 'user';

interface User {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  role: UserRole;
}

interface AuthContextType {
  user: User | null;
  login: (email: string, pass: string) => Promise<void>;
  signup: (email: string, pass: string, name: string) => Promise<void>;
  logout: () => Promise<void>;
  resendVerification: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  reloadUser: () => Promise<void>;
  isAuthenticated: boolean;
  isAuthReady: boolean;
  requireAuth: (action: () => void) => void;
  showAuthModal: boolean;
  setShowAuthModal: (show: boolean) => void;
  clearPendingAction: () => void;
  setIntendedRoute: (route: string) => void;
  getIntendedRoute: () => string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [intendedRoute, setIntendedRoute] = useState<string | null>(null);
  const pendingActionRef = React.useRef<(() => void) | null>(null);

  useEffect(() => {
    pendingActionRef.current = pendingAction;
  }, [pendingAction]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const userDocRef = doc(db, 'users', firebaseUser.uid);
          const userDoc = await getDoc(userDocRef);
          
          let role: UserRole = 'user';
          if (userDoc.exists()) {
            role = userDoc.data().role || 'user';
          } else {
            await setDoc(userDocRef, {
              name: firebaseUser.displayName || firebaseUser.email?.split('@')[0],
              email: firebaseUser.email,
              role: 'user',
              createdAt: new Date().toISOString()
            });
          }

          setUser({
            id: firebaseUser.uid,
            name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
            email: firebaseUser.email || '',
            emailVerified: firebaseUser.emailVerified,
            role: role
          });

          if (firebaseUser.emailVerified && pendingActionRef.current) {
            pendingActionRef.current();
            setPendingAction(null);
            setShowAuthModal(false);
          }
        } catch (error) {
          console.error("Error fetching user role", error);
        }
      } else {
        setUser(null);
      }
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const login = async (email: string, pass: string) => {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, pass);
      if (!userCredential.user.emailVerified) {
        toast.info('Please verify your email address.');
      } else {
        toast.success(`Welcome back! 🎉`);
        if (pendingActionRef.current) {
          pendingActionRef.current();
          setPendingAction(null);
          setShowAuthModal(false);
        }
      }
    } catch (error: any) {
      const msg = getAuthErrorMessage(error);
      toast.error(msg);
      throw error;
    }
  };

  const signup = async (email: string, pass: string, name: string) => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
      await updateProfile(userCredential.user, { displayName: name });

      // Persist the profile with a safe default role. Admin roles must be set manually.
      const userData = {
        uid: userCredential.user.uid,
        name,
        email,
        role: 'user',
        createdAt: new Date().toISOString()
      };
      console.log('📝 Creating user in Firestore:', userData);
      
      await setDoc(doc(db, 'users', userCredential.user.uid), userData, { merge: true });
      console.log('✅ User saved to Firestore successfully');
      
      // Send verification email
      await sendEmailVerification(userCredential.user);
      
      // Force user state update with name
      // Role will be fetched on next auth state change, but we can set temp state
      setUser({
        id: userCredential.user.uid,
        name: name,
        email: email,
        emailVerified: false,
        role: 'user' // Default before fetch
      });
      toast.success(`Account created! Please check your email to verify.`);
    } catch (error: any) {
      console.error('❌ Signup error:', error);
      const msg = getAuthErrorMessage(error);
      toast.error(msg);
      throw error;
    }
  };

  const resendVerification = async () => {
    if (auth.currentUser) {
      try {
        await sendEmailVerification(auth.currentUser);
        toast.success('Verification email sent! Please check your inbox.');
      } catch (error: any) {
        const msg = getAuthErrorMessage(error);
        toast.error(msg);
      }
    }
  };

  const resetPassword = async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email);
      toast.success('Password reset email sent! Check your inbox.');
    } catch (error: any) {
      const msg = getAuthErrorMessage(error);
      toast.error(msg);
      throw error;
    }
  };

  const reloadUser = async () => {
    if (auth.currentUser) {
      await auth.currentUser.reload();
      const userDocRef = doc(db, 'users', auth.currentUser.uid);
      const userDoc = await getDoc(userDocRef);
      const role = userDoc.exists() ? userDoc.data().role : 'user';

      setUser({
        id: auth.currentUser.uid,
        name: auth.currentUser.displayName || auth.currentUser.email?.split('@')[0] || 'User',
        email: auth.currentUser.email || '',
        emailVerified: auth.currentUser.emailVerified,
        role: role
      });

      if (auth.currentUser.emailVerified && pendingActionRef.current) {
        pendingActionRef.current();
        setPendingAction(null);
        setShowAuthModal(false);
      }
    }
  };

  const requireAuth = (action: () => void) => {
    if (user && user.emailVerified) {
      action();
    } else {
      setPendingAction(() => action);
      setShowAuthModal(true);
      toast.error('Login required to continue');
    }
  };

  const clearPendingAction = () => {
    setPendingAction(null);
  };

  const setIntendedRouteHandler = (route: string | null) => {
    setIntendedRoute(route);
  };

  const getIntendedRoute = (): string | null => {
    return intendedRoute;
  };

  const logout = async () => {
    try {
      await signOut(auth);
      toast.info('Logged out successfully');
    } catch (error: any) {
      toast.error('Logout failed');
    }
  };

  return (
    <AuthContext.Provider value={{ 
      user, login, signup, logout, resendVerification, resetPassword, reloadUser,
      isAuthenticated: !!user && user.emailVerified, 
      isAuthReady,
      requireAuth,
      showAuthModal,
      setShowAuthModal,
      clearPendingAction,
      setIntendedRoute: setIntendedRouteHandler,
      getIntendedRoute
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
