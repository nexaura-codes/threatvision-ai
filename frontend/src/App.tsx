import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';

// Page components
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Dashboard } from './pages/Dashboard';
import { ReportThreat } from './pages/ReportThreat';
import { ThreatFeed } from './pages/ThreatFeed';
import { ThreatDetail } from './pages/ThreatDetail';
import { Analytics } from './pages/Analytics';
import { MLDashboard } from './pages/MLDashboard';
import { AdminPanel } from './pages/AdminPanel';
import { KnowledgeCenter } from './pages/KnowledgeCenter';

// Auth guards
import { ProtectedRoute } from './components/shared/ProtectedRoute';

export const App: React.FC = () => {
  const { fetchCurrentUser, isAuthenticated, user } = useAuthStore();

  useEffect(() => {
    // Attempt to load current user on app mount if access token exists
    if (localStorage.getItem('access_token')) {
      fetchCurrentUser();
    }
  }, [fetchCurrentUser]);

  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route 
          path="/login" 
          element={isAuthenticated ? <Navigate to="/" replace /> : <Login />} 
        />
        <Route 
          path="/register" 
          element={isAuthenticated ? <Navigate to="/" replace /> : <Register />} 
        />

        {/* Protected Core App Routes */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/report"
          element={
            <ProtectedRoute>
              <ReportThreat />
            </ProtectedRoute>
          }
        />
        <Route
          path="/feed"
          element={
            <ProtectedRoute>
              <ThreatFeed />
            </ProtectedRoute>
          }
        />
        <Route
          path="/threat/:id"
          element={
            <ProtectedRoute>
              <ThreatDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="/analytics"
          element={
            <ProtectedRoute>
              <Analytics />
            </ProtectedRoute>
          }
        />
        <Route
          path="/ml"
          element={
            <ProtectedRoute>
              <MLDashboard />
            </ProtectedRoute>
          }
        />
        
        {/* Knowledge Center - Accessible by guest nodes and authenticated nodes */}
        <Route
          path="/knowledge"
          element={<KnowledgeCenter />}
        />

        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminPanel />
            </ProtectedRoute>
          }
        />

        {/* Catch-all Redirect */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};
