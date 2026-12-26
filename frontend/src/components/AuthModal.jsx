import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { getEmailTypoSuggestion } from '../utils/emailTypoCheck';
import './AuthModal.css';

export default function AuthModal({ isOpen, initialMode = 'login', onClose, onLogin, onSignup }) {
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setError('');
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  const suggestedEmail = mode === 'signup' ? getEmailTypoSuggestion(email) : null;

  async function handleSubmit(e) {
    e.preventDefault();
    if (suggestedEmail) {
      setError(`Did you mean ${suggestedEmail}? Click the suggestion above to fix it.`);
      return;
    }

    if (mode === 'signup' && password.trim().length < 6) {
      setError('Password must contain at least 6 non-whitespace characters.');
      return;
    }

    setError('');
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await onLogin({ email, password });
      } else {
        await onSignup({ name, username, email, password });
      }
      setPassword('');
      onClose();
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Account Access">
      <div className="modal-card auth-modal-card">
        <div className="modal-header">
          <h2>{mode === 'login' ? 'Welcome Back' : 'Create Account'}</h2>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="auth-mode-tabs">
          <button
            type="button"
            className={`auth-mode-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Login
          </button>
          <button
            type="button"
            className={`auth-mode-tab ${mode === 'signup' ? 'active' : ''}`}
            onClick={() => {
              setMode('signup');
              setError('');
            }}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {mode === 'signup' && (
            <>
              <label className="form-field">
                <span>Full Name</span>
                <input
                  type="text"
                  className="modal-input"
                  placeholder="e.g. Sravani Kak"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </label>

              <label className="form-field">
                <span>Username</span>
                <input
                  type="text"
                  className="modal-input"
                  placeholder="e.g. sravani_dev"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                  required
                  minLength={3}
                  maxLength={24}
                />
              </label>
            </>
          )}

          <label className="form-field">
            <span>Email Address</span>
            <input
              type="email"
              className="modal-input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>

          {suggestedEmail && (
            <div className="email-typo-hint">
              <span>
                Did you mean <strong>{suggestedEmail}</strong>?
              </span>
              <button
                type="button"
                className="email-typo-fix-btn"
                onClick={() => {
                  setEmail(suggestedEmail);
                  setError('');
                }}
              >
                Use this
              </button>
            </div>
          )}

          <label className="form-field">
            <span>Password</span>
            <input
              type="password"
              className="modal-input"
              placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter your password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />
          </label>

          {error && <p className="modal-error">{error}</p>}

          <button type="submit" className="primary-btn full-width" disabled={submitting}>
            {submitting
              ? 'Please wait...'
              : mode === 'login'
              ? 'Login to Social'
              : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
