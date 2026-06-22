import React from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, User, Award, Shield, BookOpen, Clock } from 'lucide-react';
import { authService } from '../db/auth';

export default function Navbar({ currentUser, onLogout }) {
  const navigate = useNavigate();

  const getRoleBadge = (role) => {
    switch (role) {
      case 'admin':
        return <span className="badge badge-gold"><Shield size={12} style={{ marginRight: 4 }} /> Admin</span>;
      case 'educator':
        return <span className="badge badge-blue"><BookOpen size={12} style={{ marginRight: 4 }} /> Educator</span>;
      case 'student':
        return <span className="badge badge-emerald"><Award size={12} style={{ marginRight: 4 }} /> Learner</span>;
      default:
        return <span className="badge badge-gray">User</span>;
    }
  };

  const getDashboardTitle = (role) => {
    switch (role) {
      case 'admin':
        return 'System Administration Console';
      case 'educator':
        return 'Educator Management Desk';
      case 'student':
        return 'Student Learning Suite';
      default:
        return 'Academic Portal';
    }
  };

  return (
    <header className="glass-panel" style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '16px 32px',
      borderRadius: '0 0 var(--radius-md) var(--radius-md)',
      borderTop: 'none',
      position: 'sticky',
      top: 0,
      zIndex: 100,
      width: '100%',
      marginBottom: '24px'
    }}>
        <img 
          src="/logo.png" 
          alt="HarPrabh Foundation Logo" 
          style={{
            height: '40px',
            cursor: 'pointer',
            objectFit: 'contain',
            borderRadius: '4px',
            background: 'rgba(255,255,255,0.02)',
            padding: '2px'
          }}
          onClick={() => navigate(`/${currentUser?.role}/dashboard`)}
        />
        <div>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0, letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: '8px' }}>
            HarPrabh Foundation <span style={{ color: 'var(--accent-gold)', fontSize: '0.9rem', fontWeight: 500 }}>| Academic Hub</span>
          </h2>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: 0 }}>
            {getDashboardTitle(currentUser?.role)}
          </p>
        </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          background: 'rgba(255, 255, 255, 0.03)',
          padding: '6px 16px',
          borderRadius: 'var(--radius-full)',
          border: '1px solid var(--border-glass)'
        }}>
          <div style={{
            width: '28px',
            height: '28px',
            borderRadius: '50%',
            background: 'rgba(255, 255, 255, 0.08)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center'
          }}>
            <User size={14} className="text-secondary" />
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
              {currentUser?.username}
            </div>
            <div style={{ marginTop: '2px' }}>
              {getRoleBadge(currentUser?.role)}
            </div>
          </div>
        </div>

        <button 
          onClick={onLogout}
          className="btn-danger" 
          style={{ 
            padding: '8px 14px', 
            borderRadius: 'var(--radius-full)',
            display: 'flex', 
            alignItems: 'center', 
            gap: '8px'
          }}
          title="Sign Out"
        >
          <LogOut size={14} />
          <span style={{ fontSize: '0.85rem' }}>Logout</span>
        </button>
      </div>
    </header>
  );
}
