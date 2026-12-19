import { useState } from 'react';
import { ArrowRight, Eye, EyeOff, Lock, User } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';

export default function Login() {
  const navigate = useNavigate();
  const { user, loading, login } = useAuth();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) {
    return <Navigate to="/social" replace />;
  }

  const handleFillDemo = () => {
    setIdentifier('priya@taskplanet.demo');
    setPassword('DemoUser123!');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const trimmedId = identifier.trim();
    if (!trimmedId || !password) {
      setError('Please enter your email or username and password.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      await login({ identifier: trimmedId, password });
      navigate('/social', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid login credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      mode="login"
      title="TaskPlanet Social"
      subtitle="Connect, share updates, and earn daily social rewards"
      heading="Welcome back"
      subheading="Sign in to access your feed, rewards, and profile"
    >
      {error && (
        <div className="alert alert--error" role="alert">
          <span>{error}</span>
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="form-field">
          <label htmlFor="login-identifier">Email or Username</label>
          <div className="input-wrap">
            <User size={16} className="input-leading-icon" />
            <input
              id="login-identifier"
              type="text"
              className="input-control input-control--with-icon"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="you@example.com or username"
              autoComplete="username"
              required
            />
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="login-password">Password</label>
          <div className="input-wrap">
            <Lock size={16} className="input-leading-icon" />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              className="input-control input-control--with-icon input-control--with-toggle"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              className="password-toggle-btn"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          className="btn btn--primary auth-submit-btn"
          disabled={submitting}
        >
          <span>{submitting ? 'Signing in...' : 'Log In'}</span>
          {!submitting && <ArrowRight size={17} />}
        </button>
      </form>

      <div className="auth-demo-box">
        <div className="auth-demo-box__text">
          <strong>Quick Preview Account</strong>
          <span>@priya_sharma • Ready to explore</span>
        </div>
        <button type="button" className="auth-demo-btn" onClick={handleFillDemo}>
          Fill Demo
        </button>
      </div>

      <p className="auth-footer">
        Don&apos;t have an account? <Link to="/signup">Create Account</Link>
      </p>
    </AuthLayout>
  );
}
