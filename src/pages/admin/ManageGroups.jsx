import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Check, X } from 'lucide-react';
import api from '../../db/api';

export default function ManageGroups() {
  const [groups, setGroups] = useState([]);
  const [groupInput, setGroupInput] = useState('');
  const [editingGroup, setEditingGroup] = useState(null);
  const [groupEditName, setGroupEditName] = useState('');

  const loadData = async () => {
    try {
      const gList = await api.getGroups();
      setGroups(gList);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!groupInput.trim()) return;
    try {
      await api.createGroup({ name: groupInput.trim() });
      setGroupInput('');
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleUpdateGroup = async (id) => {
    if (!groupEditName.trim()) return;
    try {
      await api.updateGroup(id, groupEditName.trim());
      setEditingGroup(null);
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteGroup = async (id) => {
    try {
      if (window.confirm('Delete this group? Students will become unassigned.')) {
        await api.deleteGroup(id);
        loadData();
      }
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '30px', alignItems: 'start', paddingBottom: '60px' }}>
      <div className="glass-panel" style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '16px' }}>Create New Group</h3>
        <form onSubmit={handleCreateGroup} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Group/Batch Name</label>
            <input
              type="text"
              placeholder="e.g. G4, Batch-A"
              value={groupInput}
              onChange={(e) => setGroupInput(e.target.value)}
              className="glass-input"
              required
            />
          </div>
          <button type="submit" className="btn-gold" style={{ justifyContent: 'center' }}>
            <Plus size={16} /> Create Group
          </button>
        </form>
      </div>

      <div className="glass-panel" style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '16px' }}>Existing Learning Groups</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {groups.map(g => (
            <div key={g.id} style={{
              padding: '16px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-glass)',
              background: 'rgba(255,255,255,0.01)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              {editingGroup === g.id ? (
                <div style={{ display: 'flex', gap: '10px', flex: 1, marginRight: '16px' }}>
                  <input
                    type="text"
                    value={groupEditName}
                    onChange={(e) => setGroupEditName(e.target.value)}
                    className="glass-input"
                  />
                  <button onClick={() => handleUpdateGroup(g.id)} className="btn-gold" style={{ padding: '8px 12px' }}><Check size={16} /></button>
                  <button onClick={() => setEditingGroup(null)} className="btn-secondary" style={{ padding: '8px 12px' }}><X size={16} /></button>
                </div>
              ) : (
                <>
                  <div>
                    <h4 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0 }}>{g.name}</h4>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Created: {new Date(g.created_at).toLocaleDateString()}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button onClick={() => { setEditingGroup(g.id); setGroupEditName(g.name); }} className="btn-secondary" style={{ padding: '6px 12px' }}>
                      <Edit2 size={12} /> Rename
                    </button>
                    {!['G1', 'G2', 'G3'].includes(g.name) && (
                      <button onClick={() => handleDeleteGroup(g.id)} className="btn-danger" style={{ padding: '6px 12px' }}>
                        <Trash2 size={12} /> Remove
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          ))}
          {groups.length === 0 && <span style={{ color: 'var(--text-muted)' }}>No groups found.</span>}
        </div>
      </div>
    </div>
  );
}
