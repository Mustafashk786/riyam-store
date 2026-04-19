import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';

export const Account: React.FC = () => {
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot' | 'verify'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, signup, isAuthenticated, user, logout, resendVerification, resetPassword, reloadUser, getIntendedRoute, setIntendedRoute } = useAuth();
  const navigate = useNavigate();

  React.useEffect(() => {
    // If logged in but not verified, force verify mode
    if (user && !user.emailVerified) {
      setMode('verify');
    }
  }, [user]);

  const handleAction = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (mode === 'signup') {
        if (!name || !email || !password) {
          toast.error('Please fill in all fields! ⚠️');
          setLoading(false);
          return;
        }
        await signup(email, password, name);
        setMode('verify');
      } else if (mode === 'login') {
        if (!email || !password) {
          toast.error('Please enter email and password! ⚠️');
          setLoading(false);
          return;
        }
        await login(email, password);
        // Navigate after successful login
        const intendedRoute = getIntendedRoute();
        if (intendedRoute) {
          setIntendedRoute(null); // Clear the intended route
          navigate(intendedRoute);
        } else {
          navigate('/'); // Default to homepage
        }
      } else if (mode === 'forgot') {
        if (!email) {
          toast.error('Please enter your email address! ⚠️');
          setLoading(false);
          return;
        }
        await resetPassword(email);
        setMode('login');
      } else if (mode === 'verify') {
        toast.info('Checking verification status...');
        await reloadUser();
        // Allow time for state to update
        setTimeout(() => {
          if (user && !user.emailVerified) {
            toast.error('Email not verified yet. Please check your inbox.');
          }
        }, 1000);
      }
    } catch (err: any) {
      // Error handled in context mostly
      console.error(err);
    } finally {
      if (mode !== 'verify') {
        setLoading(false);
      } else {
        setTimeout(() => setLoading(false), 1500);
      }
    }
  };

  if (isAuthenticated) {
    return (
      <div className="container" style={{ padding: '60px 24px', minHeight: '60vh' }}>
        <div style={{ maxWidth: '600px', margin: '0 auto', background: 'var(--card-bg)', padding: '40px', borderRadius: '16px', border: '1px solid var(--border)', textAlign: 'center' }}>
          <div style={{ width: '80px', height: '80px', background: 'linear-gradient(45deg, #ff416c, #ff4b2b)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', color: '#fff', fontSize: '32px' }}>
            <i className="fas fa-user"></i>
          </div>
          <h1 style={{ fontSize: '28px', marginBottom: '8px' }}>Welcome, {user?.name || 'User'}!</h1>
          <p style={{ color: 'var(--text-muted)', marginBottom: '30px' }}>{user?.email}</p>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '300px', margin: '0 auto' }}>
            <Link to="/orders" className="btn-primary" style={{ width: '100%' }}>
              <i className="fas fa-box" style={{ marginRight: '8px' }}></i> View Order History
            </Link>
            <button 
              onClick={() => { logout(); navigate('/'); }} 
              style={{ padding: '14px', borderRadius: '30px', border: '1px solid var(--border)', background: 'transparent', color: 'var(--text)', cursor: 'pointer', fontWeight: 600, width: '100%', transition: '0.3s' }}
              onMouseOver={(e) => e.currentTarget.style.background = 'var(--border)'}
              onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}
            >
              <i className="fas fa-sign-out-alt" style={{ marginRight: '8px' }}></i> Logout
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(-45deg, #ee7752, #e73c7e, #23a6d5, #23d5ab)',
      backgroundSize: '400% 400%',
      animation: 'gradientBG 15s ease infinite',
      padding: '20px'
    }}>
      <style>
        {`
          @keyframes gradientBG {
            0% { background-position: 0% 50%; }
            50% { background-position: 100% 50%; }
            100% { background-position: 0% 50%; }
          }
          .glass-container {
            position: relative;
            width: 100%;
            max-width: 400px;
            padding: 40px;
            background: rgba(255, 255, 255, 0.1);
            backdrop-filter: blur(20px);
            -webkit-backdrop-filter: blur(20px);
            border-radius: 20px;
            border: 1px solid rgba(255, 255, 255, 0.2);
            box-shadow: 0 15px 35px rgba(0, 0, 0, 0.2);
            color: #fff;
            overflow: hidden;
            transition: height 0.4s ease;
          }
          .glass-header { text-align: center; margin-bottom: 30px; }
          .glass-header h2 { font-weight: 600; letter-spacing: 1px; font-size: 28px; margin-bottom: 10px; }
          .toggle-box {
            display: flex;
            background: rgba(0, 0, 0, 0.2);
            border-radius: 30px;
            position: relative;
            margin-bottom: 30px;
          }
          .toggle-btn {
            flex: 1; padding: 10px; border: none; background: transparent; color: #fff;
            cursor: pointer; font-weight: 500; font-size: 14px; z-index: 1; transition: 0.3s;
          }
          #btn-bg {
            position: absolute; top: 0; left: 0; width: 50%; height: 100%;
            background: linear-gradient(45deg, #ff416c, #ff4b2b);
            border-radius: 30px; transition: left 0.4s cubic-bezier(0.68, -0.55, 0.265, 1.55);
          }
          .glass-container.login-mode #btn-bg { left: 50%; }
          .input-group { position: relative; margin-bottom: 25px; transition: 0.4s; }
          #name-group { max-height: 60px; overflow: hidden; transition: max-height 0.4s ease, opacity 0.4s ease; }
          .glass-container.login-mode #name-group,
          .glass-container.forgot-mode #name-group,
          .glass-container.verify-mode #name-group { max-height: 0; opacity: 0; margin-bottom: 0; pointer-events: none; }
          
          #password-group { max-height: 60px; overflow: hidden; transition: max-height 0.4s ease, opacity 0.4s ease; }
          .glass-container.forgot-mode #password-group,
          .glass-container.verify-mode #password-group { max-height: 0; opacity: 0; margin-bottom: 0; pointer-events: none; }
          
          #email-group { max-height: 60px; overflow: hidden; transition: max-height 0.4s ease, opacity 0.4s ease; }
          .glass-container.verify-mode #email-group { max-height: 0; opacity: 0; margin-bottom: 0; pointer-events: none; }

          .input-group i { position: absolute; left: 15px; top: 50%; transform: translateY(-50%); color: rgba(255,255,255,0.7); font-size: 18px; }
          .input-group input {
            width: 100%; padding: 15px 15px 15px 45px;
            background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.2);
            border-radius: 10px; color: #fff; font-size: 15px; outline: none; transition: 0.3s;
          }
          .input-group input:focus { border-color: #ff4b2b; background: rgba(255, 255, 255, 0.1); }
          .input-group input::placeholder { color: rgba(255, 255, 255, 0.5); }
          .submit-btn {
            width: 100%; padding: 15px; border: none; border-radius: 10px;
            background: linear-gradient(45deg, #ff416c, #ff4b2b); color: #fff;
            font-size: 16px; font-weight: 600; cursor: pointer; letter-spacing: 1px;
            box-shadow: 0 5px 15px rgba(255, 75, 43, 0.4); transition: 0.3s; margin-top: 10px;
          }
          .submit-btn:hover { transform: translateY(-3px); box-shadow: 0 8px 20px rgba(255, 75, 43, 0.6); }
          .submit-btn:active { transform: translateY(1px); }
          .text-btn { background: none; border: none; color: rgba(255,255,255,0.8); cursor: pointer; font-size: 13px; text-decoration: underline; margin-top: 15px; width: 100%; }
          .text-btn:hover { color: #fff; }
        `}
      </style>

      <div className={`glass-container ${mode}-mode`}>
        <div className="glass-header">
          <h2>
            {mode === 'login' ? 'Welcome Back' : 
             mode === 'signup' ? 'Sign Up' : 
             mode === 'forgot' ? 'Reset Password' : 'Verify Email'}
          </h2>
          <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.7)', padding: '0 20px' }}>
            {mode === 'verify' 
              ? 'We sent a verification link to your email. Please check your inbox and click the link to verify your account.' 
              : 'Join our premium community today'}
          </p>
        </div>

        {mode !== 'verify' && mode !== 'forgot' && (
          <div className="toggle-box">
            <div id="btn-bg"></div>
            <button type="button" className="toggle-btn" onClick={() => setMode('signup')}>Sign Up</button>
            <button type="button" className="toggle-btn" onClick={() => setMode('login')}>Login</button>
          </div>
        )}

        <form onSubmit={handleAction}>
          <div id="name-group" className="input-group">
            <i className="fa-regular fa-user"></i>
            <input 
              type="text" 
              placeholder="Full Name" 
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          
          <div id="email-group" className="input-group">
            <i className="fa-regular fa-envelope"></i>
            <input 
              type="email" 
              placeholder="Email Address" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          
          <div id="password-group" className="input-group">
            <i className="fa-solid fa-lock"></i>
            <input 
              type="password" 
              placeholder="Password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {mode === 'verify' && (
            <div style={{ textAlign: 'center', marginBottom: '25px' }}>
              <i className="fa-regular fa-envelope-open" style={{ fontSize: '48px', color: '#fff', marginBottom: '15px' }}></i>
              <p style={{ color: '#fff', fontSize: '14px', lineHeight: '1.5' }}>
                If you don't see the email, check your spam folder.
              </p>
            </div>
          )}

          <button type="submit" className="submit-btn" disabled={loading}>
            {loading ? 'Processing...' :
             mode === 'login' ? 'Login Now' : 
             mode === 'signup' ? 'Create Account' : 
             mode === 'forgot' ? 'Send Reset Link' : "I've Verified My Email"}
          </button>

          {mode === 'login' && (
            <button type="button" className="text-btn" onClick={() => setMode('forgot')}>
              Forgot Password?
            </button>
          )}

          {mode === 'forgot' && (
            <button type="button" className="text-btn" onClick={() => setMode('login')}>
              Back to Login
            </button>
          )}

          {mode === 'verify' && (
            <>
              <button 
                type="button" 
                className="text-btn" 
                onClick={resendVerification}
                style={{ marginTop: '15px' }}
              >
                Resend Verification Email
              </button>
              <button 
                type="button" 
                className="text-btn" 
                onClick={() => {
                  logout();
                  setMode('login');
                }}
              >
                Logout / Cancel
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  );
};
