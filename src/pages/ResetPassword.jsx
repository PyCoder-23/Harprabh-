import React, { useState } from 'react';
import { ShieldAlert, CheckCircle2, XCircle, RefreshCw } from 'lucide-react';
import api from '../db/api';

export default function ResetPassword({ currentUser, onResetSuccess }) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Criteria validation checks
  const checks = {
    length: password.length >= 8,
    letters: /[a-zA-Z]/.test(password),
    numbers: /[0-9]/.test(password),
    symbols: /[^a-zA-Z0-9]/.test(password),
    match: password && password === confirmPassword
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setError('');

    // Ensure all checks are passed
    if (!checks.length || !checks.letters || !checks.numbers || !checks.symbols) {
      setError('Password does not meet the security criteria.');
      return;
    }
    if (!checks.match) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      await api.resetPassword(password);
      onResetSuccess();
    } catch (err) {
      setError(err.message || 'System error. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      padding: '20px',
      position: 'relative'
    }}>
      <div 
        className="glass-panel animate-fade-in" 
        style={{
          width: '100%',
          maxWidth: '480px',
          padding: '40px 32px',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-lg)'
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div style={{
            background: 'var(--accent-gold-light)',
            color: 'var(--accent-gold)',
            width: '48px',
            height: '48px',
            borderRadius: '50%',
            display: 'inline-flex',
            justifyContent: 'center',
            alignItems: 'center',
            border: '1px solid var(--border-glass-glow)',
            marginBottom: '16px'
          }}>
            <ShieldAlert size={24} />
          </div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '6px' }}>
            Password Reset Required
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            The administrator has flagged your account for a forced password update. Please choose a new secure password.
          </p>
        </div>

        {error && (
          <div style={{
            background: 'var(--accent-red-light)',
            border: '1px solid rgba(239, 68, 68, 0.25)',
            borderRadius: 'var(--radius-sm)',
            padding: '12px 16px',
            color: '#fca5a5',
            fontSize: '0.85rem',
            marginBottom: '20px'
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleReset} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* New Password Input */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
              New Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter new strong password"
              className="glass-input"
              disabled={loading}
            />
          </div>

          {/* Confirm Password Input */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Confirm Password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Retype password"
              className="glass-input"
              disabled={loading}
            />
          </div>

          {/* Real-time Checklist */}
          <div style={{
            background: 'rgba(255, 255, 255, 0.02)',
            border: '1px solid var(--border-glass)',
            borderRadius: 'var(--radius-sm)',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            fontSize: '0.85rem'
          }}>
            <div style={{ fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
              Security Parameters:
            </div>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: checks.length ? 'var(--accent-emerald)' : 'var(--text-muted)' }}>
              {checks.length ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
              <span>At least 8 characters long (Currently: {password.length})</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: checks.letters ? 'var(--accent-emerald)' : 'var(--text-muted)' }}>
              {checks.letters ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
              <span>Contains letters (A-Z)</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: checks.numbers ? 'var(--accent-emerald)' : 'var(--text-muted)' }}>
              {checks.numbers ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
              <span>Contains numbers (0-9)</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: checks.symbols ? 'var(--accent-emerald)' : 'var(--text-muted)' }}>
              {checks.symbols ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
              <span>Contains symbols (!@#$%^&*)</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: checks.match ? 'var(--accent-emerald)' : 'var(--text-muted)' }}>
              {checks.match ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
              <span>Passwords match exactly</span>
            </div>
          </div>

          {/* Submit button */}
          <button
            type="submit"
            className="btn-gold"
            disabled={loading}
            style={{ justifyContent: 'center', padding: '12px' }}
          >
            {loading ? (
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <RefreshCw size={16} style={{ animation: 'spin 1s linear infinite' }} />
                Updating Security Credentials...
              </span>
            ) : (
              'Verify & Update Password'
            )}
          </button>
        </form>
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}} />
    </div>
  );
}
