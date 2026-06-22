import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Video, ShieldAlert, CheckCircle, ArrowLeft } from 'lucide-react';
import api from '../../db/api';

import ScorecardView from '../../components/ScorecardView';

export default function ProctoringViewer() {
  const { testId, username } = useParams();
  const navigate = useNavigate();

  const [recording, setRecording] = useState(null);
  const [submission, setSubmission] = useState(null);
  const [test, setTest] = useState(null);
  const [testStats, setTestStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        // Find the user by username to get their ID
        const allUsers = await api.getUsers();
        const student = allUsers.find(u => u.username === username);
        if (!student) throw new Error('Student not found');

        // Find their submission for this test
        const allSubs = await api.getSubmissions();
        const sub = allSubs.find(s => s.test_id === testId && s.student_id === student.id);
        if (!sub) throw new Error('Submission not found for this student and test');
        
        setSubmission(sub);

        // Fetch test and stats for the ScorecardView
        const fullTest = await api.getTestById(testId);
        const stats = await api.getTestStats(testId);
        setTest(fullTest);
        setTestStats(stats);

        // Fetch recordings using submission ID
        const rec = await api.getRecording(sub.id || sub._id);
        setRecording(rec);

      } catch (err) {
        console.error(err);
        alert(err.message || 'Failed to load proctoring data');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [testId, username]);

  if (loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh', color: 'var(--text-secondary)' }}>Loading Proctoring Feeds...</div>;
  }

  return (
    <div className="animate-fade-in" style={{ paddingBottom: '60px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '24px' }}>
        <button onClick={() => navigate(-1)} className="btn-secondary" style={{ padding: '8px' }}>
          <ArrowLeft size={18} />
        </button>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldAlert size={24} className="text-red" />
            Proctoring Logs: {username}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: 0 }}>Reviewing automated 20x sped-up (120 FPS) security footage.</p>
        </div>
      </div>

      {!recording ? (
        <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', marginBottom: '40px' }}>
          <Video size={48} className="text-gray" style={{ margin: '0 auto 16px auto', opacity: 0.5 }} />
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '8px' }}>No Footage Found</h3>
          <p style={{ color: 'var(--text-muted)' }}>This student may have taken the test before the proctoring feature was enabled.</p>
        </div>
      ) : recording.status === 'PROCESSING' ? (
        <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', marginBottom: '40px' }}>
          <div className="animate-pulse-glow" style={{ width: '50px', height: '50px', borderRadius: '50%', background: 'var(--accent-gold)', margin: '0 auto 20px auto' }}></div>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '8px', color: 'var(--accent-gold)' }}>Processing Video...</h3>
          <p style={{ color: 'var(--text-muted)' }}>The server is currently converting and speeding up the raw footage to 20x @ 120FPS. Check back soon.</p>
        </div>
      ) : recording.status === 'FAILED' ? (
        <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', borderColor: 'rgba(239, 68, 68, 0.3)', marginBottom: '40px' }}>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '8px', color: 'var(--accent-red)' }}>Processing Failed</h3>
          <p style={{ color: 'var(--text-muted)' }}>The server encountered an error while processing the raw video data.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '40px' }}>
          <div className="glass-panel" style={{ overflow: 'hidden' }}>
            <div style={{ padding: '15px 20px', borderBottom: '1px solid var(--border-glass)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h4 style={{ margin: 0, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Video size={16} className="text-gold" /> Webcam Feed
              </h4>
              <span className="badge badge-gold">20x Speed</span>
            </div>
            {recording.webcamUrl ? (
              <video 
                src={`http://localhost:5000${recording.webcamUrl}`} 
                controls 
                style={{ width: '100%', display: 'block', background: '#000' }}
              />
            ) : (
              <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>No webcam recording captured.</div>
            )}
          </div>

          <div className="glass-panel" style={{ overflow: 'hidden' }}>
            <div style={{ padding: '15px 20px', borderBottom: '1px solid var(--border-glass)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h4 style={{ margin: 0, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Video size={16} className="text-emerald" /> Screen Capture Feed
              </h4>
              <span className="badge badge-emerald">20x Speed</span>
            </div>
            {recording.screenUrl ? (
              <video 
                src={`http://localhost:5000${recording.screenUrl}`} 
                controls 
                style={{ width: '100%', display: 'block', background: '#000' }}
              />
            ) : (
              <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>No screen recording captured.</div>
            )}
          </div>
        </div>
      )}

      {/* Render the full Scorecard for this submission */}
      {submission && test && testStats && (
        <div style={{ marginTop: '20px' }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '16px' }}>Student Scorecard</h3>
          <ScorecardView 
            submission={submission}
            test={test}
            testStats={testStats}
            onClose={() => navigate(-1)}
          />
        </div>
      )}
    </div>
  );
}
