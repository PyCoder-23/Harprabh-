import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LayoutList, Search, Eye } from 'lucide-react';
import api from '../../db/api';

export default function ClassAnalytics({ currentUser }) {
  const [tests, setTests] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const loadData = async () => {
      try {
        const allTests = await api.getTests();
        // If admin, show all. If educator, show only their created tests.
        const filteredTests = currentUser.role === 'admin' 
          ? allTests 
          : allTests.filter(t => t.creator_id === (currentUser.id || currentUser._id));
        setTests(filteredTests);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [currentUser]);

  const displayedTests = tests.filter(t => t.title.toLowerCase().includes(search.toLowerCase()));

  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading Assesssments...</div>;
  }

  return (
    <div className="animate-fade-in" style={{ paddingBottom: '60px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '24px' }}>
        <div style={{ background: 'var(--accent-gold-light)', color: 'var(--accent-gold)', width: '42px', height: '42px', borderRadius: '50%', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <LayoutList size={20} />
        </div>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0 }}>Analytics & Proctoring</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: 0 }}>Select an assessment to view the student ranklist and security footage.</p>
        </div>
      </div>

      <div style={{ position: 'relative', marginBottom: '24px', maxWidth: '400px' }}>
        <Search size={16} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
        <input 
          type="text" 
          value={search} 
          onChange={e => setSearch(e.target.value)} 
          placeholder="Search assessments..." 
          className="glass-input" 
          style={{ paddingLeft: '42px', width: '100%' }} 
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>
        {displayedTests.length > 0 ? displayedTests.map(test => (
          <div key={test.id} className="glass-panel hover-lift" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>{test.title}</h3>
              <span className={`badge ${test.status === 'published' ? 'badge-emerald' : 'badge-gold'}`}>
                {test.status}
              </span>
            </div>
            
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              <strong>Subject:</strong> {test.subject_name} <br/>
              <strong>Duration:</strong> {test.duration_minutes} Mins
            </div>

            <button 
              onClick={() => navigate(`/${currentUser.role}/analytics/${test.id}`)} 
              className="btn-gold" 
              style={{ marginTop: 'auto', padding: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
            >
              <Eye size={16} /> View Ranklist
            </button>
          </div>
        )) : (
          <div style={{ color: 'var(--text-muted)' }}>No assessments found.</div>
        )}
      </div>
    </div>
  );
}
