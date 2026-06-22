import React, { useState, useRef, useEffect } from 'react';
import { Mail, User, Lock, Eye, EyeOff, ArrowLeft, CheckCircle, AlertTriangle, Send } from 'lucide-react';

const CLASS_OPTIONS = [
  { label: 'Class II',  value: 'II',  group: 'G1' },
  { label: 'Class III', value: 'III', group: 'G1' },
  { label: 'Class IV',  value: 'IV',  group: 'G2' },
  { label: 'Class V',   value: 'V',   group: 'G2' },
  { label: 'Class VI',  value: 'VI',  group: 'G3' },
  { label: 'Class VII', value: 'VII', group: 'G3' },
];

const OTP_LENGTH = 6;
const OTP_EXPIRY_SECONDS = 10 * 60;

export default function Register({ onRegisterSuccess, onBack }) {
  const [step, setStep] = useState(1); // 1 = details, 2 = otp, 3 = success

  // Step 1 state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [classLabel, setClassLabel] = useState('');

  // Step 2 state
  const [otp, setOtp] = useState(Array(OTP_LENGTH).fill(''));
  const [countdown, setCountdown] = useState(OTP_EXPIRY_SECONDS);
  const otpRefs = useRef([]);
  const timerRef = useRef(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successUser, setSuccessUser] = useState(null);

  // Countdown timer for step 2
  useEffect(() => {
    if (step === 2) {
      setCountdown(OTP_EXPIRY_SECONDS);
      timerRef.current = setInterval(() => {
        setCountdown(prev => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [step]);

  // Auto-redirect on success
  useEffect(() => {
    if (step === 3 && successUser) {
      const t = setTimeout(() => onRegisterSuccess(successUser), 2000);
      return () => clearTimeout(t);
    }
  }, [step, successUser, onRegisterSuccess]);

  const formatCountdown = (s) => {
    const m = Math.floor(s / 60).toString().padStart(2, '0');
    const sec = (s % 60).toString().padStart(2, '0');
    return `${m}:${sec}`;
  };

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/register/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name, password, classLabel }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send OTP.');
      setStep(2);
      setOtp(Array(OTP_LENGTH).fill(''));
      setTimeout(() => otpRefs.current[0]?.focus(), 100);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);
    if (value && index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (pasted.length > 0) {
      const newOtp = Array(OTP_LENGTH).fill('');
      pasted.split('').forEach((c, i) => { newOtp[i] = c; });
      setOtp(newOtp);
      otpRefs.current[Math.min(pasted.length, OTP_LENGTH - 1)]?.focus();
    }
    e.preventDefault();
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const otpString = otp.join('');
    if (otpString.length < OTP_LENGTH) {
      setError('Please enter all 6 digits.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/register/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp: otpString }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Verification failed.');
      // Store token like login does
      localStorage.setItem('hgp_token', data.token);
      localStorage.setItem('hgp_user', JSON.stringify(data.user));
      setSuccessUser(data.user);
      setStep(3);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    paddingLeft: '40px',
  };

  const iconWrap = (icon) => (
    <span style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', display: 'flex' }}>
      {icon}
    </span>
  );

  return (
    <div style={{ minHeight: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px', position: 'relative', overflow: 'hidden' }}>
      {/* Glow orbs matching login */}
      <div style={{ position: 'absolute', top: '20%', left: '25%', width: '300px', height: '300px', background: 'radial-gradient(circle, rgba(255, 79, 0, 0.08) 0%, transparent 70%)', filter: 'blur(40px)', zIndex: 0 }} />
      <div style={{ position: 'absolute', bottom: '25%', right: '25%', width: '350px', height: '350px', background: 'radial-gradient(circle, rgba(59, 130, 246, 0.08) 0%, transparent 70%)', filter: 'blur(50px)', zIndex: 0 }} />

      <div className="glass-panel-gold animate-fade-in" style={{ width: '100%', maxWidth: '440px', padding: '40px 32px', zIndex: 10, borderRadius: 'var(--radius-lg)' }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <img src="/logo.png" alt="Logo" style={{ height: '70px', objectFit: 'contain', borderRadius: '6px', background: 'rgba(255,255,255,0.03)', padding: '6px', marginBottom: '16px' }} />
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '6px', letterSpacing: '-0.03em' }}>
            {step === 3 ? '🎉 Welcome!' : 'Create Account'}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            {step === 1 && 'Register as a HarPrabh Foundation student'}
            {step === 2 && `OTP sent to ${email}`}
            {step === 3 && `Account created for ${successUser?.name}`}
          </p>
        </div>

        {/* Step indicator */}
        {step < 3 && (
          <div style={{ display: 'flex', gap: '6px', marginBottom: '24px', justifyContent: 'center' }}>
            {[1, 2].map(s => (
              <div key={s} style={{
                height: '4px', width: '60px', borderRadius: 'var(--radius-full)',
                background: step >= s ? 'var(--accent-gold)' : 'var(--border-glass)',
                transition: 'var(--transition-smooth)',
              }} />
            ))}
          </div>
        )}

        {/* Error */}
        {error && (
          <div style={{ background: 'var(--accent-red-light)', border: '1px solid rgba(239, 68, 68, 0.25)', borderRadius: 'var(--radius-sm)', padding: '12px 16px', color: '#fca5a5', fontSize: '0.85rem', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <AlertTriangle size={18} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {/* ── STEP 1: Details ── */}
        {step === 1 && (
          <form onSubmit={handleRequestOtp} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Name */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Full Name</label>
              <div style={{ position: 'relative' }}>
                {iconWrap(<User size={16} />)}
                <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Your full name" className="glass-input" style={inputStyle} required disabled={loading} />
              </div>
            </div>
            {/* Email */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Email Address</label>
              <div style={{ position: 'relative' }}>
                {iconWrap(<Mail size={16} />)}
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" className="glass-input" style={inputStyle} required disabled={loading} />
              </div>
            </div>
            {/* Password */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Password</label>
              <div style={{ position: 'relative' }}>
                {iconWrap(<Lock size={16} />)}
                <input type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="Choose a password (min. 6 chars)" className="glass-input" style={{ ...inputStyle, paddingRight: '40px' }} required disabled={loading} />
                <button type="button" onClick={() => setShowPassword(p => !p)} style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 0, display: 'flex' }}>
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            {/* Class */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Your Class</label>
              <select value={classLabel} onChange={e => setClassLabel(e.target.value)} required disabled={loading}
                className="glass-input" style={{ paddingLeft: '14px', appearance: 'none', cursor: 'pointer', color: classLabel ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                <option value="" disabled>Select your class</option>
                {CLASS_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label} (Group {opt.group})
                  </option>
                ))}
              </select>
            </div>

            <button type="submit" disabled={loading} className="btn-gold" style={{ justifyContent: 'center', marginTop: '10px', padding: '12px' }}>
              {loading ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span className="spinner" style={{ width: '16px', height: '16px', border: '2px solid rgba(11, 15, 25, 0.2)', borderTop: '2px solid #0b0f19', borderRadius: '50%', display: 'inline-block', animation: 'spin 0.8s linear infinite' }}></span>
                  Sending OTP...
                </span>
              ) : (
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Send size={16} /> Send OTP to Email
                </span>
              )}
            </button>

            <button type="button" onClick={onBack}
              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px', padding: '4px' }}>
              <ArrowLeft size={14} /> Back to Login
            </button>
          </form>
        )}

        {/* ── STEP 2: OTP ── */}
        {step === 2 && (
          <form onSubmit={handleVerifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <p style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '20px' }}>
                Enter the 6-digit code sent to your email.
              </p>
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }} onPaste={handleOtpPaste}>
                {otp.map((digit, i) => (
                  <input
                    key={i}
                    ref={el => otpRefs.current[i] = el}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={e => handleOtpChange(i, e.target.value)}
                    onKeyDown={e => handleOtpKeyDown(i, e)}
                    style={{
                      width: '44px', height: '52px', textAlign: 'center', fontSize: '1.4rem', fontWeight: 700,
                      background: 'var(--bg-secondary)', border: `2px solid ${digit ? 'var(--accent-gold)' : 'var(--border-glass)'}`,
                      borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)', outline: 'none', transition: 'var(--transition-smooth)',
                      boxShadow: digit ? '0 0 10px rgba(255, 79, 0, 0.1)' : 'none'
                    }}
                    disabled={loading}
                  />
                ))}
              </div>
            </div>

            {/* Countdown */}
            <div style={{ textAlign: 'center', fontSize: '0.8rem', color: countdown > 30 ? 'var(--text-muted)' : 'var(--accent-red)' }}>
              {countdown > 0 ? <>Code expires in <strong>{formatCountdown(countdown)}</strong></> : 'Code expired. Please go back and try again.'}
            </div>

            <button type="submit" disabled={loading || countdown === 0} className="btn-gold" style={{ justifyContent: 'center', padding: '12px' }}>
              {loading ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span className="spinner" style={{ width: '16px', height: '16px', border: '2px solid rgba(11, 15, 25, 0.2)', borderTop: '2px solid #0b0f19', borderRadius: '50%', display: 'inline-block', animation: 'spin 0.8s linear infinite' }}></span>
                  Verifying...
                </span>
              ) : (
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CheckCircle size={16} /> Verify &amp; Create Account
                </span>
              )}
            </button>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '16px' }}>
              <button type="button" onClick={() => { setStep(1); setError(''); }}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '0.8rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <ArrowLeft size={13} /> Change details
              </button>
              <button type="button" onClick={handleRequestOtp} disabled={loading || countdown > (OTP_EXPIRY_SECONDS - 30)}
                style={{ background: 'none', border: 'none', color: countdown > (OTP_EXPIRY_SECONDS - 30) ? 'var(--text-muted)' : 'var(--accent-gold)', fontSize: '0.8rem', cursor: 'pointer', fontWeight: 600 }}>
                Resend OTP
              </button>
            </div>
          </form>
        )}

        {/* ── STEP 3: Success ── */}
        {step === 3 && (
          <div style={{ textAlign: 'center', padding: '10px 0' }}>
            <div style={{ width: '70px', height: '70px', background: 'var(--accent-emerald-light)', border: '2px solid rgba(16,185,129,0.3)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
              <CheckCircle size={36} color="var(--accent-emerald)" />
            </div>
            <h2 style={{ color: 'var(--text-primary)', fontSize: '1.3rem', fontWeight: 700, marginBottom: '8px' }}>
              Welcome, {successUser?.name}!
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              Your account has been created. Taking you to your dashboard...
            </p>
            <div style={{ marginTop: '20px', height: '3px', background: 'var(--border-glass)', borderRadius: 'var(--radius-full)', overflow: 'hidden' }}>
              <div style={{ height: '100%', background: 'linear-gradient(90deg, var(--accent-gold), #e04600)', borderRadius: 'var(--radius-full)', animation: 'progressBar 2s linear forwards' }} />
            </div>
          </div>
        )}
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        @keyframes progressBar { from { width: 0% } to { width: 100% } }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}} />
    </div>
  );
}
