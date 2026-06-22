import React, { useState, useEffect } from 'react';
import { Volume2, Trash2 } from 'lucide-react';
import api from '../../db/api';

export default function ManageAnnouncements({ currentUser }) {
  const [announcements, setAnnouncements] = useState([]);
  const [myGroups, setMyGroups] = useState([]);
  const [form, setForm] = useState({ title: '', content: '', groupId: '' });

  const loadData = async () => {
    try {
      const allAnnouncements = await api.getAnnouncements();
      const allGroups = await api.getGroups();
      const user = await api.getCurrentUser();
      
      const assignedGIds = user?.group_ids || [];
      setAnnouncements(allAnnouncements);
      setMyGroups(allGroups.filter(g => assignedGIds.includes(g.id)));
      
      if (assignedGIds.length > 0 && !form.groupId) {
        setForm(prev => ({ ...prev, groupId: assignedGIds[0] }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.groupId) {
      alert("Please select a target group.");
      return;
    }
    try {
      await api.createAnnouncement({
        title: form.title,
        content: form.content,
        groupId: form.groupId
      });
      setForm({ title: '', content: '', groupId: myGroups[0]?.id || '' });
      loadData();
    } catch (err) {
      console.error(err);
      alert('Failed to post announcement');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this announcement permanently?')) {
      try {
        await api.deleteAnnouncement(id);
        loadData();
      } catch (err) {
        console.error(err);
      }
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '30px', alignItems: 'start', paddingBottom: '60px' }}>
      <div className="glass-panel" style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '16px' }}>Broadcast Announcement</h3>
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Target Audience</label>
            <select value={form.groupId} onChange={e => setForm({...form, groupId: e.target.value})} className="glass-input" required>
              <option value="">-- Select Group --</option>
              {myGroups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Headline</label>
            <input type="text" value={form.title} onChange={e => setForm({...form, title: e.target.value})} className="glass-input" required />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Message Body</label>
            <textarea value={form.content} onChange={e => setForm({...form, content: e.target.value})} className="glass-input" style={{ height: '120px', resize: 'none' }} required />
          </div>

          <button type="submit" className="btn-gold" style={{ justifyContent: 'center' }}>
            <Volume2 size={16} /> Post Notice
          </button>
        </form>
      </div>

      <div className="glass-panel" style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '16px' }}>Active Broadcasts</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {announcements.length === 0 && <span style={{ color: 'var(--text-muted)' }}>No active announcements.</span>}
          {announcements.map(a => (
            <div key={a.id} style={{ padding: '16px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-glass)', background: 'rgba(255,255,255,0.01)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                <div>
                  <h4 style={{ fontSize: '1.05rem', fontWeight: 700, margin: '0 0 4px 0', color: 'var(--text-primary)' }}>{a.title}</h4>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Posted on {new Date(a.created_at).toLocaleDateString()}</span>
                </div>
                <button onClick={() => handleDelete(a.id)} className="btn-secondary" style={{ padding: '4px', background: 'transparent', border: 'none', color: 'var(--text-muted)' }}>
                  <Trash2 size={14} />
                </button>
              </div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.5', margin: 0, whiteSpace: 'pre-wrap' }}>
                {a.content}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
