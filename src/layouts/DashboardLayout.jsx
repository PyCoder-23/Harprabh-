import React from 'react';
import { Outlet, Navigate, useLocation } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Navbar from '../components/Navbar';

export default function DashboardLayout({ currentUser, onLogout }) {
  const location = useLocation();

  if (!currentUser) {
    return <Navigate to="/" replace />;
  }

  // We can pass the current pathname as the 'activeTab' equivalent to Sidebar and Navbar 
  // so they can highlight the right link. We'll use the first segment of the path after the role.
  const pathParts = location.pathname.split('/');
  const activeTab = pathParts.length > 2 ? pathParts[2] : 'dashboard';

  return (
    <div className="app-container">
      {/* Floating glass navigation sidebar */}
      <Sidebar 
        role={currentUser.role} 
        activeTab={activeTab}
      />

      {/* Main layout content wrapper */}
      <div className="main-content">
        <Navbar 
          currentUser={currentUser} 
          onLogout={onLogout} 
          activeTab={activeTab}
        />

        <main style={{ padding: '0 8px' }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
