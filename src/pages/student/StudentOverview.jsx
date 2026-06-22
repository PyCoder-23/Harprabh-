import React, { useState, useEffect } from 'react';
import { Award, Layers, BookOpen, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../db/api';

export default function StudentOverview({ currentUser }) {
  const [stats, setStats] = useState({ exams: 0, pending: 0, completed: 0, avg: 0 });
  const [studentGroup, setStudentGroup] = useState(null);
  const [announcements, setAnnouncements] = useState([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const allGroups = await api.getGroups();
        const gObj = allGroups.find(g => g.id === currentUser.group_id);
        setStudentGroup(gObj || { name: 'Unassigned Group' });

        const tests = await api.getTests();
        const subs = await api.getSubmissions();
        const ann = await api.getAnnouncements();

        setAnnouncements(ann);

        const publishedTests = tests.filter(t => t.status === 'published');
        const completedIds = subs.map(s => s.test_id);
        
        let totalScore = 0;
        subs.forEach(s => totalScore += s.score);

        setStats({
          exams: publishedTests.length,
          completed: subs.length,
          pending: publishedTests.length - subs.length,
          avg: subs.length > 0 ? (totalScore / subs.length).toFixed(1) : 0
        });
      } catch (err) {
        console.error(err);
      }
    };
    loadData();
  }, [currentUser]);

  return (
    <div className="animate-fade-in" style={{ paddingBottom: '60px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '24px' }}>
        <div>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '8px' }}>
            <span className="badge badge-emerald">{studentGroup?.name} Cohort</span>
            <span className="badge badge-gray">Academic Year 2026-27</span>
          </div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, margin: '0 0 4px 0', letterSpacing: '-0.02em' }}>
            Welcome back, {currentUser.username}
          </h2>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            You have <strong style={{ color: 'var(--accent-gold)' }}>{stats.pending} pending assessments</strong> remaining.
          </p>
        </div>
        <Link to="/student/exams" className="btn-gold" style={{ textDecoration: 'none' }}>
          View Pending Assessments
        </Link>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', marginBottom: '40px' }}>
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ background: 'var(--accent-gold-light)', color: 'var(--accent-gold)', width: '50px', height: '50px', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <Award size={24} />
          </div>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Global Average</span>
            <h3 style={{ fontSize: '1.8rem', fontWeight: 800, margin: '2px 0 0 0' }}>{stats.avg}</h3>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ background: 'var(--accent-blue-light)', color: '#60a5fa', width: '50px', height: '50px', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <BookOpen size={24} />
          </div>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Tests Available</span>
            <h3 style={{ fontSize: '1.8rem', fontWeight: 800, margin: '2px 0 0 0' }}>{stats.exams}</h3>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ background: 'var(--accent-emerald-light)', color: 'var(--accent-emerald)', width: '50px', height: '50px', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <Layers size={24} />
          </div>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Completed</span>
            <h3 style={{ fontSize: '1.8rem', fontWeight: 800, margin: '2px 0 0 0' }}>{stats.completed}</h3>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ background: 'rgba(255, 255, 255, 0.04)', color: 'var(--text-primary)', width: '50px', height: '50px', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <Clock size={24} />
          </div>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Pending</span>
            <h3 style={{ fontSize: '1.8rem', fontWeight: 800, margin: '2px 0 0 0' }}>{stats.pending}</h3>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px' }}>
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '20px' }}>Recent Academic Announcements</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {announcements.length === 0 && <span style={{ color: 'var(--text-muted)' }}>No recent announcements.</span>}
            {announcements.slice(0, 3).map((ann) => (
              <div key={ann.id} style={{ padding: '16px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-glass)', background: 'rgba(255,255,255,0.01)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <strong style={{ fontSize: '0.95rem', color: 'var(--accent-gold)' }}>{ann.title}</strong>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{new Date(ann.created_at).toLocaleDateString()}</span>
                </div>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0, lineHeight: '1.5' }}>
                  {ann.content}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '20px' }}>Performance Trajectory</h3>
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '200px', border: '1px dashed var(--border-glass)', borderRadius: 'var(--radius-sm)', color: 'var(--text-muted)' }}>
            [Chart Simulation: Scores over time]
          </div>
        </div>
      </div>
    </div>
  );
}
