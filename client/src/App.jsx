import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import SignUpPage from './pages/SignUpPage';
import ChangePassword from './pages/ChangePassword';
import SetNewPassword from './pages/SetNewPassword';
import Dashboard from './pages/Dashboard';
import StudentDashboard from './pages/StudentDashboard';
import AdminDashboard from './pages/AdminDashboard';
import AdminRecordViolation from './pages/AdminRecordViolation';
import AdminStudents from './pages/AdminStudents';
import AdminCases from './pages/AdminCases';
import AdminResolvedCases from './pages/AdminResolvedCases';
import AdminStudentDetail from './pages/AdminStudentDetail';
import ReportViolation from './pages/ReportViolation';
import StudentRecords from './pages/StudentRecords';
import LandingPage from './pages/LandingPage';

function RootRoute() {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-screen"><div className="spinner" /></div>;
  if (user) {
    const role = user?.role || 'student';
    const to = role === 'admin' ? '/admin' : '/student-dashboard';
    return <Navigate to={to} replace />;
  }
  return <LandingPage />;
}

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-screen"><div className="spinner" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function PublicRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-screen"><div className="spinner" /></div>;
  if (user) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
      <Route path="/sign-up" element={<PublicRoute><SignUpPage /></PublicRoute>} />
      <Route path="/change-password" element={<PublicRoute><ChangePassword /></PublicRoute>} />
      <Route path="/set-new-password" element={<PublicRoute><SetNewPassword /></PublicRoute>} />
      <Route path="/" element={<RootRoute />} />
      <Route path="/student-dashboard" element={<ProtectedRoute><StudentDashboard /></ProtectedRoute>} />
      <Route path="/report" element={<ProtectedRoute><ReportViolation /></ProtectedRoute>} />
      <Route path="/student-records" element={<ProtectedRoute><StudentRecords /></ProtectedRoute>} />
      <Route path="/admin" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
      <Route path="/admin/record" element={<ProtectedRoute><AdminRecordViolation /></ProtectedRoute>} />
      <Route path="/admin/students" element={<ProtectedRoute><AdminStudents /></ProtectedRoute>} />
      <Route path="/admin/student/:id" element={<ProtectedRoute><AdminStudentDetail /></ProtectedRoute>} />
      <Route path="/admin/cases" element={<ProtectedRoute><AdminCases /></ProtectedRoute>} />
      <Route path="/admin/resolved" element={<ProtectedRoute><AdminResolvedCases /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
