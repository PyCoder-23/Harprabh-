import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye } from 'lucide-react';
import api from '../../db/api';

export default function MyResults({ currentUser }) {
  const [submissions, setSubmissions] = useState([]);
  const [tests, setTests] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const loadData = async () => {
      try {
        const allTests = await api.getTests();
        const mySubmissions = await api.getSubmissions();
        setTests(allTests);
        setSubmissions(mySubmissions);
      } catch (err) {
        console.error(err);
      }
    };
    loadData();
  }, []);

  const handleReviewSubmission = (sub) => {
    navigate(`/student/results/${sub.id || sub._id}`);
  };

  return (
    <>
      <div className="glass-panel" style={{ padding: '28px', paddingBottom: '60px' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '6px' }}>Past Results & Scorecards</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '30px' }}>Review your past exams, identify mistakes, and download diagnostic scorecards.</p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
          {submissions.map(sub => {
            const testObj = tests.find(t => t.id === sub.test_id);
            if (!testObj) return null;
            return (
              <div key={sub.id} style={{
                padding: '20px',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-glass)',
                background: 'rgba(255,255,255,0.01)',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <h4 style={{ fontSize: '1.1rem', fontWeight: 700, margin: '0 0 4px 0' }}>{testObj.title}</h4>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Submitted: {new Date(sub.submitted_at).toLocaleDateString()}</span>
                  </div>
                  <div style={{ background: 'rgba(16, 185, 129, 0.1)', color: 'var(--accent-emerald)', padding: '6px 12px', borderRadius: 'var(--radius-sm)', fontWeight: 800, fontSize: '1.1rem' }}>
                    {sub.score} <span style={{ fontSize: '0.75rem', fontWeight: 500 }}>/ {testObj.question_count}</span>
                  </div>
                </div>

                <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                  <button onClick={() => handleReviewSubmission(sub)} className="btn-secondary" style={{ width: '100%', justifyContent: 'center', borderColor: 'var(--border-glass-glow)', color: 'var(--accent-gold)' }}>
                    <Eye size={16} /> View Scorecard & Analysis
                  </button>
                </div>
              </div>
            );
          })}
          {submissions.length === 0 && (
            <div style={{ gridColumn: '1 / -1', padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
              You haven't completed any assessments yet.
            </div>
          )}
        </div>
      </div>
    </>
  );
}
