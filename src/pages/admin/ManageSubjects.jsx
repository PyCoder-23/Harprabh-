import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Check, X } from 'lucide-react';
import api from '../../db/api';

export default function ManageSubjects() {
  const [subjects, setSubjects] = useState([]);
  const [subjectInput, setSubjectInput] = useState('');
  const [editingSubject, setEditingSubject] = useState(null);
  const [subjectEditName, setSubjectEditName] = useState('');

  const loadData = async () => {
    try {
      const sList = await api.getSubjects();
      setSubjects(sList);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateSubject = async (e) => {
    e.preventDefault();
    if (!subjectInput.trim()) return;
    try {
      await api.createSubject({ name: subjectInput.trim() });
      setSubjectInput('');
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleUpdateSubject = async (id) => {
    if (!subjectEditName.trim()) return;
    try {
      await api.updateSubject(id, subjectEditName.trim());
      setEditingSubject(null);
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteSubject = async (id) => {
    try {
      if (window.confirm('Delete this subject? Educators will lose teaching records.')) {
        await api.deleteSubject(id);
        loadData();
      }
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '30px', alignItems: 'start', paddingBottom: '60px' }}>
      <div className="glass-panel" style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '16px' }}>Add Subject Domain</h3>
        <form onSubmit={handleCreateSubject} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Subject Name</label>
            <input
              type="text"
              placeholder="e.g. Physics, History"
              value={subjectInput}
              onChange={(e) => setSubjectInput(e.target.value)}
              className="glass-input"
              required
            />
          </div>
          <button type="submit" className="btn-gold" style={{ justifyContent: 'center' }}>
            <Plus size={16} /> Create Subject
          </button>
        </form>
      </div>

      <div className="glass-panel" style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '16px' }}>Existing Course Subjects</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {subjects.map(s => (
            <div key={s.id} style={{
              padding: '16px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-glass)',
              background: 'rgba(255,255,255,0.01)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              {editingSubject === s.id ? (
                <div style={{ display: 'flex', gap: '10px', flex: 1, marginRight: '16px' }}>
                  <input
                    type="text"
                    value={subjectEditName}
                    onChange={(e) => setSubjectEditName(e.target.value)}
                    className="glass-input"
                  />
                  <button onClick={() => handleUpdateSubject(s.id)} className="btn-gold" style={{ padding: '8px 12px' }}><Check size={16} /></button>
                  <button onClick={() => setEditingSubject(null)} className="btn-secondary" style={{ padding: '8px 12px' }}><X size={16} /></button>
                </div>
              ) : (
                <>
                  <div>
                    <h4 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0 }}>{s.name}</h4>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Domain Seeding Date: {new Date(s.created_at).toLocaleDateString()}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button onClick={() => { setEditingSubject(s.id); setSubjectEditName(s.name); }} className="btn-secondary" style={{ padding: '6px 12px' }}>
                      <Edit2 size={12} /> Rename
                    </button>
                    {!['Mathematics', 'Science', 'English'].includes(s.name) && (
                      <button onClick={() => handleDeleteSubject(s.id)} className="btn-danger" style={{ padding: '6px 12px' }}>
                        <Trash2 size={12} /> Remove
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          ))}
          {subjects.length === 0 && <span style={{ color: 'var(--text-muted)' }}>No subjects found.</span>}
        </div>
      </div>
    </div>
  );
}
