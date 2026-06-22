import React, { useState, useEffect } from 'react';
import { Play, CheckCircle, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../db/api';

export default function MyExams({ currentUser }) {
  const [tests, setTests] = useState([]);
  const [submissions, setSubmissions] = useState([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const allTests = await api.getTests();
        const mySubmissions = await api.getSubmissions();
        setTests(allTests.filter(t => t.status === 'published'));
        setSubmissions(mySubmissions);
      } catch (err) {
        console.error(err);
      }
    };
    loadData();
  }, []);

  return (
    <div className="glass-panel" style={{ padding: '28px', paddingBottom: '60px' }}>
      <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '6px' }}>My Assessments</h2>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '30px' }}>Start new quizzes or review pending tests.</p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' }}>
        {tests.map(test => {
          const isSubmitted = submissions.some(s => s.test_id === test.id);
          const isPastDeadline = test.deadline && new Date(test.deadline) < new Date();
          
          return (
            <div key={test.id} style={{
              padding: '24px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-glass)',
              background: 'linear-gradient(180deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0.01) 100%)',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <span className="badge badge-gold" style={{ marginBottom: '8px' }}>{test.subject_name}</span>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 800, margin: '0 0 6px 0', color: 'var(--text-primary)' }}>{test.title}</h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>{test.description}</p>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '16px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Clock size={12} /> {test.duration_minutes} Minutes
                </span>
                <span>•</span>
                <span>{test.question_count} Questions</span>
              </div>

              {test.deadline && (
                <div style={{ fontSize: '0.75rem', color: isPastDeadline ? 'var(--accent-red)' : 'var(--text-secondary)' }}>
                  <strong>Deadline:</strong> {new Date(test.deadline).toLocaleString()}
                </div>
              )}

              <div style={{ marginTop: 'auto', paddingTop: '16px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                {isSubmitted ? (
                  <button className="btn-secondary" style={{ width: '100%', justifyContent: 'center', opacity: 0.7 }} disabled>
                    <CheckCircle size={16} /> Completed
                  </button>
                ) : isPastDeadline ? (
                  <button className="btn-secondary" style={{ width: '100%', justifyContent: 'center', opacity: 0.5, color: 'var(--accent-red)' }} disabled>
                    Deadline Passed
                  </button>
                ) : (
                  <Link to={`/student/exams/${test.id}/take`} className="btn-gold" style={{ width: '100%', justifyContent: 'center', textDecoration: 'none', display: 'flex', alignItems: 'center' }}>
                    <Play size={16} /> Enter Examination
                  </Link>
                )}
              </div>
            </div>
          );
        })}
        {tests.length === 0 && (
          <div style={{ gridColumn: '1 / -1', padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
            No assessments are currently available for your cohort.
          </div>
        )}
      </div>
    </div>
  );
}
