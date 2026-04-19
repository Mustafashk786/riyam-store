import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';

export const AuthModal: React.FC = () => {
  const { showAuthModal, setShowAuthModal, login, signup, user, reloadUser, clearPendingAction } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup' | 'verify'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);

  if (!showAuthModal) return null;

  const handleClose = () => {
    setShowAuthModal(false);
    clearPendingAction();
  };

  const handleAction = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (mode === 'login') {
        if (!email || !password) {
          toast.error('Please enter email and password!');
          setLoading(false);
          return;
        }
        await login(email, password);
        // Auth context will detect and run pending action if verified
      } else if (mode === 'signup') {
        if (!name || !email || !password) {
          toast.error('Please fill in all fields!');
          setLoading(false);
          return;
        }
        await signup(email, password, name);
        setMode('verify');
      } else if (mode === 'verify') {
         toast.info('Checking verification status...');
         await reloadUser();
      }
    } catch (err) {
      console.error(err);
    } finally {
      if (mode !== 'verify') {
        setLoading(false);
      } else {
        setTimeout(() => setLoading(false), 1500);
      }
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0, left: 0, width: '100%', height: '100%',
      backgroundColor: 'rgba(0,0,0,0.5)',
      backdropFilter: 'blur(4px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 99999
    }}>
      <div style={{
        background: 'var(--white)',
        padding: '30px',
        borderRadius: '16px',
        width: '90%',
        maxWidth: '400px',
        position: 'relative',
        boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
        animation: 'fade-up 0.3s ease-out'
      }}>
        <button 
          onClick={handleClose}
          style={{ position: 'absolute', top: '15px', right: '15px', background: 'transparent', border: 'none', fontSize: '20px', cursor: 'pointer', color: 'var(--text-muted)' }}
        >
          <i className="fas fa-times"></i>
        </button>

        <h2 style={{ marginBottom: '10px', textAlign: 'center' }}>Please login to continue</h2>
        <p style={{ textAlign: 'center', color: 'var(--text-muted)', marginBottom: '20px', fontSize: '14px' }}>
          You need an account to perform this action.
        </p>

        {mode === 'verify' ? (
          <div style={{ textAlign: 'center' }}>
            <div style={{ width: '60px', height: '60px', background: 'rgba(255,105,180,0.1)', color: 'var(--pink)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', fontSize: '24px' }}>
              <i className="fas fa-envelope-open-text"></i>
            </div>
            <h3 style={{ marginBottom: '8px' }}>Verify Your Email</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '24px' }}>
              We've sent a verification link to <strong>{email}</strong>. Please check your inbox and click the link to continue.
            </p>
            <button onClick={handleAction} disabled={loading} className="btn-primary" style={{ width: '100%', marginBottom: '12px' }}>
              {loading ? 'Checking...' : 'I have verified my email'}
            </button>
          </div>
        ) : (
          <form onSubmit={handleAction} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {mode === 'signup' && (
              <div className="form-group">
                <label>Full Name</label>
                <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="John Doe" />
              </div>
            )}
            <div className="form-group">
              <label>Email Address</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" />
            </div>
            <button type="submit" disabled={loading} className="btn-primary" style={{ width: '100%', marginTop: '8px' }}>
              {loading ? 'Please wait...' : (mode === 'login' ? 'Login' : 'Create Account')}
            </button>
          </form>
        )}

        {mode !== 'verify' && (
          <div style={{ marginTop: '20px', textAlign: 'center', fontSize: '14px', color: 'var(--text-muted)' }}>
            {mode === 'login' ? (
              <>Don't have an account? <button onClick={() => setMode('signup')} style={{ background: 'none', border: 'none', color: 'var(--pink)', cursor: 'pointer', fontWeight: 600 }}>Sign up</button></>
            ) : (
              <>Already have an account? <button onClick={() => setMode('login')} style={{ background: 'none', border: 'none', color: 'var(--pink)', cursor: 'pointer', fontWeight: 600 }}>Login</button></>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
