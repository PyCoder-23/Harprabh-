import React, { useState, useEffect } from 'react';
import { Users, BookOpen, Layers, Activity } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../db/api';

export default function EducatorOverview({ currentUser }) {
  const [stats, setStats] = useState({ students: 0, tests: 0, resources: 0, groups: 0 });
  const [recentSubs, setRecentSubs] = useState([]);
  
  useEffect(() => {
    const loadData = async () => {
      try {
        const tests = await api.getTests();
        const resources = await api.getResources();
        const subs = await api.getSubmissions();
        const educatorUser = await api.getCurrentUser();
        const myGroups = educatorUser?.group_ids || [];
        
        let allUsers = [];
        try { allUsers = await api.getUsers(); } catch (e) {}

        const myStudents = allUsers.filter(u => u.role === 'student' && myGroups.includes(u.group_id));

        setStats({
          students: myStudents.length,
          tests: tests.length,
          resources: resources.length,
          groups: myGroups.length
        });
        
        setRecentSubs(subs.slice(0, 10)); // Just a snapshot
      } catch (err) {
        console.error(err);
      }
    };
    loadData();
  }, []);

  return (
    <div className="animate-fade-in" style={{ paddingBottom: '60px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '24px' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, margin: '0 0 4px 0', letterSpacing: '-0.02em' }}>
            Welcome back, Prof. {currentUser.username}
          </h2>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Here is what's happening with your classes today.
          </p>
        </div>
        <Link to="/educator/tests" className="btn-gold" style={{ textDecoration: 'none' }}>
          Create New Quiz
        </Link>
      </div>
      
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '20px',
        marginBottom: '40px'
      }}>
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ background: 'var(--accent-gold-light)', color: 'var(--accent-gold)', width: '50px', height: '50px', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <Users size={24} />
          </div>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>My Students</span>
            <h3 style={{ fontSize: '1.8rem', fontWeight: 800, margin: '2px 0 0 0' }}>{stats.students}</h3>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ background: 'var(--accent-blue-light)', color: '#60a5fa', width: '50px', height: '50px', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <BookOpen size={24} />
          </div>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Active Tests</span>
            <h3 style={{ fontSize: '1.8rem', fontWeight: 800, margin: '2px 0 0 0' }}>{stats.tests}</h3>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ background: 'var(--accent-emerald-light)', color: 'var(--accent-emerald)', width: '50px', height: '50px', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <Layers size={24} />
          </div>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Shared Resources</span>
            <h3 style={{ fontSize: '1.8rem', fontWeight: 800, margin: '2px 0 0 0' }}>{stats.resources}</h3>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ background: 'rgba(255, 255, 255, 0.04)', color: 'var(--text-primary)', width: '50px', height: '50px', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <Activity size={24} />
          </div>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Assigned Groups</span>
            <h3 style={{ fontSize: '1.8rem', fontWeight: 800, margin: '2px 0 0 0' }}>{stats.groups}</h3>
          </div>
        </div>
      </div>
    </div>
  );
}
