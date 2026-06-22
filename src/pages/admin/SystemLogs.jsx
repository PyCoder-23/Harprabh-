import React, { useState, useEffect } from 'react';
import api from '../../db/api';

export default function SystemLogs() {
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const logList = await api.getActivityLogs();
        setLogs(logList);
      } catch (err) {
        console.error(err);
      }
    };
    loadData();
  }, []);

  return (
    <div className="glass-panel" style={{ padding: '24px', paddingBottom: '60px' }}>
      <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '6px' }}>Security Audit Trail</h2>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '24px' }}>Immutable ledger tracking administrative updates, user registrations, and system resets.</p>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {logs.map((log) => (
          <div key={log.id} style={{
            padding: '16px 20px',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-glass)',
            background: 'rgba(255,255,255,0.01)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px'
          }}>
            <div>
              <span className="badge badge-gold" style={{ marginRight: '12px' }}>{log.action}</span>
              <strong style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>{log.details}</strong>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                Triggered by user: <span style={{ color: 'var(--accent-gold)' }}>{log.username}</span>
              </div>
            </div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              {new Date(log.timestamp).toLocaleString()}
            </span>
          </div>
        ))}
        {logs.length === 0 && (
          <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No activity logs found.</span>
        )}
      </div>
    </div>
  );
}
