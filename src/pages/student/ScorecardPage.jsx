import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../db/api';
import ScorecardView from '../../components/ScorecardView';

export default function ScorecardPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [submission, setSubmission] = useState(null);
  const [test, setTest] = useState(null);
  const [testStats, setTestStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const subs = await api.getSubmissions();
        const sub = subs.find(s => s.id === id);
        
        if (!sub) {
          alert('Submission not found.');
          navigate('/student/results');
          return;
        }
        
        const fullTest = await api.getTestById(sub.test_id);
        const stats = await api.getTestStats(sub.test_id);
        
        setSubmission(sub);
        setTest(fullTest);
        setTestStats(stats);
        setLoading(false);
      } catch (err) {
        console.error(err);
        alert('Failed to load scorecard.');
        navigate('/student/results');
      }
    };
    loadData();
  }, [id, navigate]);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <p style={{ color: 'var(--text-secondary)' }}>Loading Analysis...</p>
      </div>
    );
  }

  return (
    <div style={{ paddingBottom: '60px' }}>
      <ScorecardView 
        submission={submission} 
        test={test} 
        testStats={testStats}
        onClose={() => navigate(-1)} 
      />
    </div>
  );
}
