import React, { useState, useEffect } from 'react';
import { Users, Layers, BookOpen, Activity, UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../db/api';

export default function AdminOverview() {
  const [stats, setStats] = useState({ users: 0, groups: 0, subjects: 0, logs: 0, submissions: 0 });
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const uList = await api.getUsers();
        const gList = await api.getGroups();
        const sList = await api.getSubjects();
        const logList = await api.getActivityLogs();
        const subList = await api.getSubmissions();

        setLogs(logList);
        setStats({
          users: uList.length,
          groups: gList.length,
          subjects: sList.length,
          logs: logList.length,
          submissions: subList.length
        });
      } catch (err) {
        console.error(err);
      }
    };
    loadData();
  }, []);

  return (
    <div className="animate-fade-in" style={{ paddingBottom: '60px' }}>
      <h2 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '24px', letterSpacing: '-0.02em' }}>
        Administrator Control Center
      </h2>
      
      {/* Metric cards grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '20px',
        marginBottom: '40px'
      }}>
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ background: 'var(--accent-gold-light)', color: 'var(--accent-gold)', width: '50px', height: '50px', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <Users size={24} />
          </div>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Active Directory</span>
            <h3 style={{ fontSize: '1.8rem', fontWeight: 800, margin: '2px 0 0 0' }}>{stats.users}</h3>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ background: 'var(--accent-blue-light)', color: '#60a5fa', width: '50px', height: '50px', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <Layers size={24} />
          </div>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Academic Groups</span>
            <h3 style={{ fontSize: '1.8rem', fontWeight: 800, margin: '2px 0 0 0' }}>{stats.groups}</h3>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ background: 'var(--accent-emerald-light)', color: 'var(--accent-emerald)', width: '50px', height: '50px', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <BookOpen size={24} />
          </div>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Subject Domains</span>
            <h3 style={{ fontSize: '1.8rem', fontWeight: 800, margin: '2px 0 0 0' }}>{stats.subjects}</h3>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ background: 'rgba(255, 255, 255, 0.04)', color: 'var(--text-primary)', width: '50px', height: '50px', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <Activity size={24} />
          </div>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Global Exam Scores</span>
            <h3 style={{ fontSize: '1.8rem', fontWeight: 800, margin: '2px 0 0 0' }}>{stats.submissions}</h3>
          </div>
        </div>
      </div>

      {/* Quick links & logs snapshot */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '30px', alignItems: 'start' }}>
        <div className="glass-panel" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>System Live Activity</h3>
            <span className="badge badge-emerald">Live Stream</span>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxHeight: '420px', overflowY: 'auto', paddingRight: '8px' }}>
            {logs.slice(0, 10).map((log) => (
              <div key={log.id} style={{
                padding: '12px 16px',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-glass)',
                background: 'rgba(255, 255, 255, 0.01)',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="badge badge-gold" style={{ fontSize: '0.65rem' }}>{log.action}</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-primary)', margin: 0 }}>{log.details}</p>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Operated by: {log.username}</span>
              </div>
            ))}
            {logs.length === 0 && <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No recent activity.</span>}
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '6px' }}>Harprabh Shortcuts</h3>
          <Link to="/admin/users" className="btn-gold" style={{ justifyContent: 'center', textDecoration: 'none' }}>
            <UserPlus size={16} /> Add New User
          </Link>
          <div style={{ padding: '16px', background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border-glass)', borderRadius: 'var(--radius-sm)' }}>
            <h4 style={{ fontSize: '0.9rem', color: 'var(--accent-gold)', marginBottom: '8px' }}>Configuration Guide</h4>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: '1.4', margin: 0 }}>
              Educators can only be assigned to existing groups and subjects. Create Groups and Subjects before building educator credentials to avoid gaps.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
