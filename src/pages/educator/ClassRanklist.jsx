import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Trophy, Medal, Video } from 'lucide-react';
import api from '../../db/api';

export default function ClassRanklist({ currentUser }) {
  const { testId } = useParams();
  const navigate = useNavigate();
  
  const [test, setTest] = useState(null);
  const [rankedSubmissions, setRankedSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const fullTest = await api.getTestById(testId);
        setTest(fullTest);

        const allSubs = await api.getSubmissions();
        const testSubs = allSubs.filter(s => s.test_id === testId);

        // We need usernames, so fetch all users
        const allUsers = await api.getUsers();
        
        const enrichedSubs = testSubs.map(s => {
          const u = allUsers.find(user => user.id === s.student_id);
          return {
            ...s,
            username: u ? u.username : 'Unknown Student'
          };
        });

        // Sort descending by score
        enrichedSubs.sort((a, b) => b.score - a.score);
        setRankedSubmissions(enrichedSubs);

      } catch (err) {
        console.error(err);
        alert('Failed to load ranklist');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [testId]);

  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading Ranklist...</div>;
  }

  return (
    <div className="animate-fade-in" style={{ paddingBottom: '60px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '24px' }}>
        <button onClick={() => navigate(-1)} className="btn-secondary" style={{ padding: '8px' }}>
          <ArrowLeft size={18} />
        </button>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Trophy size={24} className="text-gold" />
            Ranklist: {test?.title}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: 0 }}>
            {rankedSubmissions.length} students have attempted this assessment.
          </p>
        </div>
      </div>

      <div className="glass-panel" style={{ overflow: 'hidden' }}>
        {rankedSubmissions.length > 0 ? (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid var(--border-glass)' }}>
                <th style={{ padding: '16px', textAlign: 'left', width: '60px' }}>Rank</th>
                <th style={{ padding: '16px', textAlign: 'left' }}>Student</th>
                <th style={{ padding: '16px', textAlign: 'right' }}>Score</th>
                <th style={{ padding: '16px', textAlign: 'center', width: '140px' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {rankedSubmissions.map((sub, idx) => (
                <tr key={sub.id} style={{ borderBottom: '1px solid var(--border-glass)', transition: 'background 0.2s' }}>
                  <td style={{ padding: '16px', fontWeight: 700, color: idx < 3 ? 'var(--accent-gold)' : 'var(--text-secondary)' }}>
                    #{idx + 1}
                  </td>
                  <td style={{ padding: '16px', fontWeight: 600 }}>{sub.username}</td>
                  <td style={{ padding: '16px', textAlign: 'right', fontWeight: 700, color: 'var(--accent-emerald)' }}>
                    {sub.score}
                  </td>
                  <td style={{ padding: '16px', textAlign: 'center' }}>
                    <button 
                      onClick={() => navigate(`/${currentUser.role}/exam/${testId}/student/${sub.username}`)}
                      className="btn-secondary"
                      style={{ padding: '6px 12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px', margin: '0 auto', border: '1px solid var(--accent-gold)', color: 'var(--accent-gold)' }}
                    >
                      <Video size={14} /> Review
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
            No students have completed this assessment yet.
          </div>
        )}
      </div>
    </div>
  );
}
