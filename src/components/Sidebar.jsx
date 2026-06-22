import React from 'react';
import { Link } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users, 
  Layers, 
  BookOpen, 
  History, 
  FileSpreadsheet, 
  UploadCloud, 
  Megaphone, 
  BarChart3, 
  PenTool, 
  GraduationCap, 
  Settings 
} from 'lucide-react';

export default function Sidebar({ role, activeTab }) {
  const getAdminItems = () => [
    { id: 'dashboard', label: 'Console Hub', icon: LayoutDashboard },
    { id: 'users', label: 'User Directory', icon: Users },
    { id: 'groups', label: 'Group Desk', icon: Layers },
    { id: 'subjects', label: 'Subject Library', icon: BookOpen },
    { id: 'logs', label: 'Audit Trail', icon: History },
    { id: 'analytics', label: 'Performance Analytics', icon: BarChart3 }
  ];

  const getEducatorItems = () => [
    { id: 'dashboard', label: 'Teaching Center', icon: LayoutDashboard },
    { id: 'tests', label: 'Test Generator', icon: PenTool },
    { id: 'resources', label: 'Resources Bank', icon: UploadCloud },
    { id: 'announcements', label: 'Board Ticker', icon: Megaphone },
    { id: 'analytics', label: 'Performance Analytics', icon: BarChart3 }
  ];

  const getStudentItems = () => [
    { id: 'dashboard', label: 'My Classroom', icon: LayoutDashboard },
    { id: 'exams', label: 'Test Desk', icon: PenTool },
    { id: 'results', label: 'Result Cards', icon: GraduationCap }
  ];

  const getItems = () => {
    switch (role) {
      case 'admin': return getAdminItems();
      case 'educator': return getEducatorItems();
      case 'student': return getStudentItems();
      default: return [];
    }
  };

  const items = getItems();

  return (
    <aside className="glass-panel" style={{
      width: '260px',
      position: 'fixed',
      top: '16px',
      left: '16px',
      bottom: '16px',
      display: 'flex',
      flexDirection: 'column',
      padding: '24px 16px',
      zIndex: 90,
      borderRadius: 'var(--radius-lg)'
    }}>
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        paddingBottom: '24px',
        borderBottom: '1px solid var(--border-glass)',
        marginBottom: '28px',
        gap: '12px'
      }}>
        <img 
          src="/logo.png" 
          alt="HarPrabh Foundation" 
          style={{
            width: '100%',
            maxHeight: '48px',
            objectFit: 'contain',
            borderRadius: '4px',
            background: 'rgba(255, 255, 255, 0.03)',
            padding: '4px'
          }}
        />
        <div style={{ textAlign: 'center' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--accent-gold)', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
            EduManager
          </span>
        </div>
      </div>

      {/* Navigation items */}
      <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <Link
              key={item.id}
              to={`/${role}/${item.id}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 16px',
                borderRadius: 'var(--radius-sm)',
                border: 'none',
                background: isActive ? 'var(--accent-gold-light)' : 'transparent',
                color: isActive ? 'var(--accent-gold)' : 'var(--text-secondary)',
                fontWeight: isActive ? 600 : 500,
                fontSize: '0.9rem',
                cursor: 'pointer',
                textAlign: 'left',
                textDecoration: 'none',
                width: '100%',
                transition: 'var(--transition-smooth)',
                boxShadow: isActive ? 'inset 0 0 10px rgba(255, 79, 0, 0.05)' : 'none',
                borderLeft: isActive ? '3px solid var(--accent-gold)' : '3px solid transparent'
              }}
              className="sidebar-item"
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Sidebar Footer */}
      <div style={{
        paddingTop: '16px',
        borderTop: '1px solid var(--border-glass)',
        marginTop: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px'
      }}>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center' }}>
          HarPrabh Foundation v1.0.0
        </div>
        <div style={{ fontSize: '0.7rem', color: 'var(--accent-emerald)', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent-emerald)', display: 'inline-block' }}></span>
          System Online
        </div>
      </div>
    </aside>
  );
}
