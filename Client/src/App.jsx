import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAuth } from './context/AuthContext';
import LoginPage    from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ChatPage     from './pages/ChatPage';
import JoinRoomPage from './pages/JoinRoomPage';
import ProfilePage  from './pages/ProfilePage';

function PrivateRoute({ children }) {
  const { currentUser, loading } = useAuth();
  if (loading) return <div className="loading-screen"><div className="logo-pulse">⚡</div></div>;
  return currentUser ? children : <Navigate to="/login" replace />;
}

function PublicRoute({ children }) {
  const { currentUser, loading } = useAuth();
  if (loading) return <div className="loading-screen"><div className="logo-pulse">⚡</div></div>;
  return !currentUser ? children : <Navigate to="/" replace />;
}

export default function App() {
  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background:    'rgba(20,16,50,0.97)',
            color:         '#f1f5f9',
            border:        '1px solid rgba(124,58,237,0.35)',
            backdropFilter:'blur(12px)',
            borderRadius:  '12px',
            fontSize:      '14px',
            maxWidth:      '340px'
          },
          success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
          error:   { iconTheme: { primary: '#ef4444', secondary: '#fff' } }
        }}
      />
      <Routes>
        <Route path="/login"    element={<PublicRoute><LoginPage /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
        <Route path="/join/:token" element={<JoinRoomPage />} />
        <Route path="/profile"  element={<PrivateRoute><ProfilePage /></PrivateRoute>} />
        <Route path="/"         element={<PrivateRoute><ChatPage /></PrivateRoute>} />
        <Route path="*"         element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}