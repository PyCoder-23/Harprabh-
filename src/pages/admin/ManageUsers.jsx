import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Lock, X, Eye, EyeOff } from 'lucide-react';
import api from '../../db/api';

export default function ManageUsers({ currentUser }) {
  const [users, setUsers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [subjects, setSubjects] = useState([]);
  
  // Modals / Editors state
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null); // null means "Create"
  const [userForm, setUserForm] = useState({
    username: '',
    password: '',
    role: 'student',
    groupId: '', // student assignment
    groupIds: [], // educator groups
    subjectIds: [], // educator subjects
    forceReset: false
  });

  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState('all');
  const [userError, setUserError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const loadData = async () => {
    try {
      const uList = await api.getUsers();
      const gList = await api.getGroups();
      const sList = await api.getSubjects();
      setUsers(uList);
      setGroups(gList);
      setSubjects(sList);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveUser = async (e) => {
    e.preventDefault();
    setUserError('');

    if (!userForm.username) {
      setUserError('Username is required.');
      return;
    }

    if (userForm.role === 'student') {
      if (!userForm.groupId) {
        setUserError('A student must belong to exactly one group.');
        return;
      }
    } else if (userForm.role === 'educator') {
      if (userForm.groupIds.length === 0) {
        setUserError('An educator must belong to at least one group.');
        return;
      }
      if (userForm.subjectIds.length === 0) {
        setUserError('An educator must teach at least one subject.');
        return;
      }
    }

    try {
      if (editingUser) {
        const updateData = {
          username: userForm.username,
          forceReset: userForm.forceReset
        };
        
        if (userForm.password) updateData.password = userForm.password;
        
        if (userForm.role === 'student') {
          updateData.groupId = userForm.groupId;
        } else {
          updateData.groupIds = userForm.groupIds;
          updateData.subjectIds = userForm.subjectIds;
        }

        await api.updateUser(editingUser.id, updateData);
      } else {
        if (!userForm.password) {
          setUserError('Password is required for new users.');
          return;
        }
        
        await api.createUser({
          username: userForm.username,
          password: userForm.password,
          role: userForm.role,
          groupId: userForm.groupId,
          groupIds: userForm.groupIds,
          subjectIds: userForm.subjectIds,
          forceReset: userForm.forceReset
        });
      }

      setUserModalOpen(false);
      resetUserForm();
      loadData();
    } catch (err) {
      setUserError(err.message || 'Error occurred.');
    }
  };

  const handleEditUserClick = (u) => {
    setEditingUser(u);
    setUserForm({
      username: u.username,
      password: '',
      role: u.role,
      groupId: u.group_id || '',
      groupIds: u.group_ids || [],
      subjectIds: u.subject_ids || [],
      forceReset: u.must_reset_password || false
    });
    setUserModalOpen(true);
  };

  const handleDeleteUser = async (id) => {
    if (id === currentUser.id) {
      alert('You cannot delete your own admin account.');
      return;
    }
    if (window.confirm('Are you sure you want to delete this user? All historical records will be archived.')) {
      try {
        await api.deleteUser(id);
        loadData();
      } catch (err) {
        console.error(err);
        alert('Failed to delete user.');
      }
    }
  };

  const handleForceResetPassword = async (u) => {
    if (window.confirm(`Force password reset next login for user "${u.username}"?`)) {
      try {
        await api.forcePasswordReset(u.id);
        loadData();
      } catch (err) {
        console.error(err);
        alert('Failed to force password reset.');
      }
    }
  };

  const resetUserForm = () => {
    setEditingUser(null);
    setUserForm({
      username: '',
      password: '',
      role: 'student',
      groupId: groups[0]?.id || '',
      groupIds: [],
      subjectIds: [],
      forceReset: false
    });
    setUserError('');
  };

  const toggleGroupCheckbox = (id) => {
    const list = [...userForm.groupIds];
    if (list.includes(id)) {
      setUserForm({ ...userForm, groupIds: list.filter(gid => gid !== id) });
    } else {
      list.push(id);
      setUserForm({ ...userForm, groupIds: list });
    }
  };

  const toggleSubjectCheckbox = (id) => {
    const list = [...userForm.subjectIds];
    if (list.includes(id)) {
      setUserForm({ ...userForm, subjectIds: list.filter(sid => sid !== id) });
    } else {
      list.push(id);
      setUserForm({ ...userForm, subjectIds: list });
    }
  };

  const filteredUsers = users.filter(u => {
    const matchesSearch = u.username.toLowerCase().includes(userSearch.toLowerCase());
    const matchesFilter = userFilter === 'all' || u.role === userFilter;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="glass-panel" style={{ padding: '28px', paddingBottom: '60px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '24px' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>User Directory</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: 0 }}>Administer platform access, group assignments, and security passwords.</p>
        </div>
        
        <button onClick={() => { resetUserForm(); setUserModalOpen(true); }} className="btn-gold">
          <Plus size={16} /> Add Academic Account
        </button>
      </div>

      <div style={{ display: 'flex', gap: '16px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <input
          type="text"
          placeholder="Search by username..."
          value={userSearch}
          onChange={(e) => setUserSearch(e.target.value)}
          className="glass-input"
          style={{ maxWidth: '280px' }}
        />
        
        <select
          value={userFilter}
          onChange={(e) => setUserFilter(e.target.value)}
          className="glass-input"
          style={{ maxWidth: '180px', cursor: 'pointer' }}
        >
          <option value="all">All Roles</option>
          <option value="admin">Administrators</option>
          <option value="educator">Educators</option>
          <option value="student">Learners (Students)</option>
        </select>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '700px' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-glass)' }}>
              <th style={{ padding: '12px 16px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Username</th>
              <th style={{ padding: '12px 16px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Role</th>
              <th style={{ padding: '12px 16px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Group / Class</th>
              <th style={{ padding: '12px 16px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Subject Focus</th>
              <th style={{ padding: '12px 16px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Security Flag</th>
              <th style={{ padding: '12px 16px', color: 'var(--text-secondary)', fontSize: '0.85rem', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map((u) => (
              <tr key={u.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)', transition: '0.2s' }}>
                <td style={{ padding: '16px', fontSize: '0.9rem', fontWeight: 600 }}>{u.username}</td>
                <td style={{ padding: '16px' }}>
                  {u.role === 'admin' && <span className="badge badge-gold">Admin</span>}
                  {u.role === 'educator' && <span className="badge badge-blue">Educator</span>}
                  {u.role === 'student' && <span className="badge badge-emerald">Learner</span>}
                </td>
                <td style={{ padding: '16px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  {u.role === 'student' ? u.group_name : u.role === 'educator' ? u.group_names?.join(', ') || 'None' : 'ALL'}
                </td>
                <td style={{ padding: '16px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  {u.role === 'student' ? 'All Subjects' : u.role === 'educator' ? u.subject_names?.join(', ') || 'None' : 'ALL'}
                </td>
                <td style={{ padding: '16px' }}>
                  {u.must_reset_password ? (
                    <span className="badge badge-red" style={{ fontSize: '0.65rem' }}>Force Reset Active</span>
                  ) : (
                    <span className="badge badge-gray" style={{ fontSize: '0.65rem' }}>Safe Credentials</span>
                  )}
                </td>
                <td style={{ padding: '16px', textAlign: 'right' }}>
                  <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                    <button onClick={() => handleEditUserClick(u)} className="btn-secondary" style={{ padding: '6px 12px' }} title="Edit user settings">
                      <Edit2 size={12} /> Edit
                    </button>
                    
                    {u.role !== 'admin' && (
                      <>
                        <button onClick={() => handleForceResetPassword(u)} className="btn-secondary" style={{ padding: '6px 12px', borderColor: 'var(--border-glass-glow)', color: 'var(--accent-gold)' }} title="Force password reset on next login">
                          <Lock size={12} /> Force Reset
                        </button>
                        
                        <button onClick={() => handleDeleteUser(u.id)} className="btn-danger" style={{ padding: '6px 12px' }} title="Delete user permanently">
                          <Trash2 size={12} />
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {filteredUsers.length === 0 && (
              <tr>
                <td colSpan="6" style={{ padding: '40px', textTransform: 'uppercase', color: 'var(--text-muted)', fontSize: '0.8rem', textAlign: 'center' }}>
                  No accounts found matching filter search parameters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {userModalOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(7, 10, 18, 0.75)', backdropFilter: 'blur(8px)',
          display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 200, padding: '20px'
        }}>
          <div className="glass-panel animate-fade-in" style={{ width: '100%', maxWidth: '520px', padding: '30px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 800, margin: 0 }}>
                {editingUser ? `Configure Account: ${editingUser.username}` : 'Add Academic Access'}
              </h3>
              <button onClick={() => setUserModalOpen(false)} style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            {userError && (
              <div style={{ background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.25)', borderRadius: 'var(--radius-sm)', padding: '12px 16px', color: 'var(--accent-red)', fontWeight: 600, fontSize: '0.85rem', marginBottom: '20px' }}>
                {userError}
              </div>
            )}

            <form onSubmit={handleSaveUser} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Username</label>
                <input type="text" value={userForm.username} onChange={(e) => setUserForm({ ...userForm, username: e.target.value })} placeholder="Enter unique username" className="glass-input" required />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                  Password {editingUser && <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}>(Leave empty to keep current)</span>}
                </label>
                <div style={{ position: 'relative' }}>
                  <input type={showPassword ? 'text' : 'password'} value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} placeholder={editingUser ? 'Enter new password if replacing' : 'Minimum 8 chars'} className="glass-input" style={{ paddingRight: '40px' }} required={!editingUser} />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {!editingUser && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Role Context</label>
                  <select value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value })} className="glass-input">
                    <option value="student">Learner (Student)</option>
                    <option value="educator">Educator (Teacher)</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>
              )}

              {userForm.role === 'student' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Primary Group Assignment</label>
                  <select value={userForm.groupId} onChange={(e) => setUserForm({ ...userForm, groupId: e.target.value })} className="glass-input" required>
                    <option value="">-- Select a Group --</option>
                    {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                  </select>
                </div>
              )}

              {userForm.role === 'educator' && (
                <>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Teaching Groups</label>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-glass)' }}>
                      {groups.map(g => (
                        <label key={g.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', cursor: 'pointer' }}>
                          <input type="checkbox" checked={userForm.groupIds.includes(g.id)} onChange={() => toggleGroupCheckbox(g.id)} style={{ accentColor: 'var(--accent-gold)' }} />
                          {g.name}
                        </label>
                      ))}
                    </div>
                  </div>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Teaching Subjects</label>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-glass)' }}>
                      {subjects.map(s => (
                        <label key={s.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', cursor: 'pointer' }}>
                          <input type="checkbox" checked={userForm.subjectIds.includes(s.id)} onChange={() => toggleSubjectCheckbox(s.id)} style={{ accentColor: 'var(--accent-gold)' }} />
                          {s.name}
                        </label>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '16px' }}>
                <button type="button" onClick={() => setUserModalOpen(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-gold" style={{ padding: '10px 24px' }}>{editingUser ? 'Save Changes' : 'Create User'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
