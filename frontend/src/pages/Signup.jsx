import { useState } from 'react';
import { ArrowRight, AtSign, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';

export default function Signup() {
  const navigate = useNavigate();
  const { user, loading, register } = useAuth();

  const [form, setForm] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) {
    return <Navigate to="/social" replace />;
  }

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (error) setError('');
  };

  const validateForm = () => {
    const name = form.name.trim();
    const username = form.username.trim();
    const email = form.email.trim();

    if (name.length < 2) {
      return 'Full name must be at least 2 characters.';
    }
    if (!/^[a-zA-Z0-9_]{3,30}$/.test(username)) {
      return 'Username must be 3–30 characters using only letters, numbers, and underscores.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return 'Please enter a valid email address.';
    }
    if (form.password.length < 6) {
      return 'Password must be at least 6 characters.';
    }
    if (form.password !== form.confirmPassword) {
      return 'Passwords do not match.';
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      await register({
        name: form.name.trim(),
        username: form.username.trim().toLowerCase(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        confirmPassword: form.confirmPassword,
      });
      navigate('/social', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to create account.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      mode="signup"
      title="Join TaskPlanet"
      subtitle="Create your account to post, like, comment & earn points"
      heading="Create Account"
      subheading="Set up your creator profile in seconds"
    >
      {error && (
        <div className="alert alert--error" role="alert">
          <span>{error}</span>
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="form-field">
          <label htmlFor="signup-name">Full Name</label>
          <div className="input-wrap">
            <User size={16} className="input-leading-icon" />
            <input
              id="signup-name"
              type="text"
              className="input-control input-control--with-icon"
              value={form.name}
              onChange={handleChange('name')}
              placeholder="Amit Manmode"
              required
            />
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="signup-username">Username</label>
          <div className="input-wrap">
            <AtSign size={16} className="input-leading-icon" />
            <input
              id="signup-username"
              type="text"
              className="input-control input-control--with-icon"
              value={form.username}
              onChange={handleChange('username')}
              placeholder="amitmatorx"
              autoComplete="username"
              required
            />
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="signup-email">Email</label>
          <div className="input-wrap">
            <Mail size={16} className="input-leading-icon" />
            <input
              id="signup-email"
              type="email"
              className="input-control input-control--with-icon"
              value={form.email}
              onChange={handleChange('email')}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="signup-password">Password</label>
          <div className="input-wrap">
            <Lock size={16} className="input-leading-icon" />
            <input
              id="signup-password"
              type={showPassword ? 'text' : 'password'}
              className="input-control input-control--with-icon input-control--with-toggle"
              value={form.password}
              onChange={handleChange('password')}
              placeholder="At least 6 characters"
              autoComplete="new-password"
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

        <div className="form-field">
          <label htmlFor="signup-confirm">Confirm Password</label>
          <div className="input-wrap">
            <Lock size={16} className="input-leading-icon" />
            <input
              id="signup-confirm"
              type={showPassword ? 'text' : 'password'}
              className="input-control input-control--with-icon"
              value={form.confirmPassword}
              onChange={handleChange('confirmPassword')}
              placeholder="Re-enter your password"
              autoComplete="new-password"
              required
            />
          </div>
        </div>

        <button
          type="submit"
          className="btn btn--primary auth-submit-btn"
          disabled={submitting}
        >
          <span>{submitting ? 'Creating account...' : 'Sign Up'}</span>
          {!submitting && <ArrowRight size={17} />}
        </button>
      </form>

      <p className="auth-footer">
        Already have an account? <Link to="/login">Log In</Link>
      </p>
    </AuthLayout>
  );
}
