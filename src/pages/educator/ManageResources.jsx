import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Check, X, FileText, Upload } from 'lucide-react';
import api from '../../db/api';

export default function ManageResources({ currentUser }) {
  const [resources, setResources] = useState([]);
  const [myGroups, setMyGroups] = useState([]);
  const [mySubjects, setMySubjects] = useState([]);
  const [resourceForm, setResourceForm] = useState({ title: '', description: '', fileName: '', fileSize: '', subjectId: '', groupId: '' });

  const loadData = async () => {
    try {
      const allResources = await api.getResources();
      const allGroups = await api.getGroups();
      const allSubjects = await api.getSubjects();
      const user = await api.getCurrentUser();
      
      const assignedGIds = user?.group_ids || [];
      const assignedSIds = user?.subject_ids || [];

      setResources(allResources);
      setMyGroups(allGroups.filter(g => assignedGIds.includes(g.id)));
      setMySubjects(allSubjects.filter(s => assignedSIds.includes(s.id)));
      
      if (assignedSIds.length > 0 && !resourceForm.subjectId) {
        setResourceForm(prev => ({ ...prev, subjectId: assignedSIds[0] }));
      }
      if (assignedGIds.length > 0 && !resourceForm.groupId) {
        setResourceForm(prev => ({ ...prev, groupId: assignedGIds[0] }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setResourceForm({
        ...resourceForm,
        fileName: file.name,
        fileSize: (file.size / 1024 / 1024).toFixed(2) + ' MB'
      });
    }
  };

  const handleSaveResource = async (e) => {
    e.preventDefault();
    if (!resourceForm.fileName) {
      alert("Please attach a file.");
      return;
    }
    if (!resourceForm.groupId) {
      alert("Please select a target group.");
      return;
    }

    try {
      await api.createResource({
        title: resourceForm.title,
        description: resourceForm.description,
        subjectId: resourceForm.subjectId,
        groupId: resourceForm.groupId,
        fileName: resourceForm.fileName,
        fileSize: resourceForm.fileSize
      });
      setResourceForm({ title: '', description: '', fileName: '', fileSize: '', subjectId: mySubjects[0]?.id || '', groupId: myGroups[0]?.id || '' });
      loadData();
    } catch (err) {
      console.error(err);
      alert('Failed to upload resource');
    }
  };

  const handleDeleteResource = async (id) => {
    if (window.confirm('Delete this resource permanently?')) {
      try {
        await api.deleteResource(id);
        loadData();
      } catch (err) {
        console.error(err);
      }
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '30px', alignItems: 'start', paddingBottom: '60px' }}>
      <div className="glass-panel" style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '16px' }}>Distribute Document</h3>
        <form onSubmit={handleSaveResource} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Target Audience</label>
            <select value={resourceForm.groupId} onChange={e => setResourceForm({...resourceForm, groupId: e.target.value})} className="glass-input" required>
              <option value="">-- Select Group --</option>
              {myGroups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Domain / Subject</label>
            <select value={resourceForm.subjectId} onChange={e => setResourceForm({...resourceForm, subjectId: e.target.value})} className="glass-input" required>
              {mySubjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Title</label>
            <input type="text" value={resourceForm.title} onChange={e => setResourceForm({...resourceForm, title: e.target.value})} className="glass-input" required />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Description / Context</label>
            <textarea value={resourceForm.description} onChange={e => setResourceForm({...resourceForm, description: e.target.value})} className="glass-input" style={{ height: '80px', resize: 'none' }} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Attach File</label>
            <div style={{ border: '1px dashed var(--border-glass)', borderRadius: 'var(--radius-sm)', padding: '20px', textAlign: 'center', background: 'rgba(255,255,255,0.01)' }}>
              <input type="file" id="resource-upload" onChange={handleFileUpload} style={{ display: 'none' }} />
              <label htmlFor="resource-upload" style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                <div style={{ background: 'rgba(15,23,42,0.3)', width: '40px', height: '40px', borderRadius: '50%', display: 'flex', justifyContent: 'center', alignItems: 'center', color: 'var(--accent-gold)' }}>
                  <Upload size={18} />
                </div>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                  {resourceForm.fileName ? resourceForm.fileName : 'Browse for document'}
                </span>
                {resourceForm.fileSize && <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{resourceForm.fileSize}</span>}
              </label>
            </div>
          </div>

          <button type="submit" className="btn-gold" style={{ justifyContent: 'center' }}>
            Publish Resource
          </button>
        </form>
      </div>

      <div className="glass-panel" style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '16px' }}>Library Vault</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {resources.length === 0 && <span style={{ color: 'var(--text-muted)' }}>No resources uploaded.</span>}
          {resources.map(r => (
            <div key={r.id} style={{ padding: '16px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-glass)', background: 'rgba(255,255,255,0.01)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{ background: 'rgba(255,255,255,0.03)', padding: '12px', borderRadius: '8px', color: 'var(--accent-gold)' }}>
                  <FileText size={24} />
                </div>
                <div>
                  <h4 style={{ fontSize: '1rem', fontWeight: 700, margin: '0 0 4px 0' }}>{r.title}</h4>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', gap: '12px' }}>
                    <span>Size: {r.file_size}</span>
                    <span>Uploaded: {new Date(r.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
              <button onClick={() => handleDeleteResource(r.id)} className="btn-danger" style={{ padding: '6px 10px' }} title="Revoke access">
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
