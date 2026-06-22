import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { authService } from './db/auth';

// Pages
import Login from './pages/Login';
import ResetPassword from './pages/ResetPassword';

// Layout
import DashboardLayout from './layouts/DashboardLayout';

// Admin Pages
import AdminOverview from './pages/admin/AdminOverview';
import ManageUsers from './pages/admin/ManageUsers';
import ManageGroups from './pages/admin/ManageGroups';
import ManageSubjects from './pages/admin/ManageSubjects';
import SystemLogs from './pages/admin/SystemLogs';

// Educator Pages
import EducatorOverview from './pages/educator/EducatorOverview';
import ManageTests from './pages/educator/ManageTests';
import ManageResources from './pages/educator/ManageResources';
import ManageAnnouncements from './pages/educator/ManageAnnouncements';
import ClassAnalytics from './pages/educator/ClassAnalytics';
import ClassRanklist from './pages/educator/ClassRanklist';
import ProctoringViewer from './pages/educator/ProctoringViewer';

// Student Pages
import StudentOverview from './pages/student/StudentOverview';
import MyExams from './pages/student/MyExams';
import TakeExam from './pages/student/TakeExam';
import MyResults from './pages/student/MyResults';
import ScorecardPage from './pages/student/ScorecardPage';

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize DB and Load User Session on startup
  useEffect(() => {
    const init = async () => {
      const sessionUser = await authService.getCurrentUser();
      if (sessionUser) {
        setCurrentUser(sessionUser);
      }
      setIsLoading(false);
    };
    init();
  }, []);

  const handleLoginSuccess = (user) => {
    setCurrentUser(user);
  };

  const handleLogout = () => {
    authService.logout();
    setCurrentUser(null);
  };

  const handlePasswordResetComplete = () => {
    const updatedUser = authService.getCurrentUser();
    setCurrentUser(updatedUser);
  };

  if (isLoading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        background: '#0b0f19',
        color: '#f8fafc',
        fontFamily: 'sans-serif'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div className="spinner" style={{
            width: '40px',
            height: '40px',
            border: '3px solid rgba(245, 158, 11, 0.1)',
            borderTop: '3px solid var(--accent-gold)',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 16px auto'
          }}></div>
          <h3>Configuring Academic Console...</h3>
        </div>
        <style dangerouslySetInnerHTML={{__html: `
          @keyframes spin { to { transform: rotate(360deg); } }
        `}} />
      </div>
    );
  }

  // 1. Not Authenticated
  if (!currentUser) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  // 2. Authenticated but Forced Password Reset Flag Active
  if (currentUser.must_reset_password) {
    return (
      <ResetPassword 
        currentUser={currentUser} 
        onResetSuccess={handlePasswordResetComplete} 
      />
    );
  }

  // 3. Fully Authenticated Main Layout
  return (
    <Routes>
      <Route path="/" element={<Navigate to={`/${currentUser.role}/dashboard`} replace />} />
      
      {/* Student standalone exam route (no sidebar) */}
      <Route path="/student/exams/:id/take" element={<TakeExam currentUser={currentUser} />} />

      {/* Dashboard Layout Wrapper */}
      <Route element={<DashboardLayout currentUser={currentUser} onLogout={handleLogout} />}>
        
        {/* Admin Routes */}
        {currentUser.role === 'admin' && (
          <>
            <Route path="/admin/dashboard" element={<AdminOverview />} />
            <Route path="/admin/users" element={<ManageUsers currentUser={currentUser} />} />
            <Route path="/admin/groups" element={<ManageGroups />} />
            <Route path="/admin/subjects" element={<ManageSubjects />} />
            <Route path="/admin/logs" element={<SystemLogs />} />
            <Route path="/admin/analytics" element={<ClassAnalytics currentUser={currentUser} />} />
            <Route path="/admin/analytics/:testId" element={<ClassRanklist currentUser={currentUser} />} />
            <Route path="/admin/exam/:testId/student/:username" element={<ProctoringViewer />} />
          </>
        )}

        {/* Educator Routes */}
        {currentUser.role === 'educator' && (
          <>
            <Route path="/educator/dashboard" element={<EducatorOverview currentUser={currentUser} />} />
            <Route path="/educator/tests" element={<ManageTests currentUser={currentUser} />} />
            <Route path="/educator/resources" element={<ManageResources currentUser={currentUser} />} />
            <Route path="/educator/announcements" element={<ManageAnnouncements currentUser={currentUser} />} />
            <Route path="/educator/analytics" element={<ClassAnalytics currentUser={currentUser} />} />
            <Route path="/educator/analytics/:testId" element={<ClassRanklist currentUser={currentUser} />} />
            <Route path="/educator/exam/:testId/student/:username" element={<ProctoringViewer />} />
          </>
        )}

        {/* Student Routes */}
        {currentUser.role === 'student' && (
          <>
            <Route path="/student/dashboard" element={<StudentOverview currentUser={currentUser} />} />
            <Route path="/student/exams" element={<MyExams currentUser={currentUser} />} />
            <Route path="/student/results" element={<MyResults currentUser={currentUser} />} />
            <Route path="/student/results/:id" element={<ScorecardPage />} />
          </>
        )}

        {/* Catch-all fallback */}
        <Route path="*" element={<Navigate to={`/${currentUser.role}/dashboard`} replace />} />
      </Route>
    </Routes>
  );
}
