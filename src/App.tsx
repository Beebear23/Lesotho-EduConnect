import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { useAuth } from './contexts/AuthContext';
import LandingPage from './components/LandingPage';
import Login from './components/auth/Login';
import AdminRegister from './components/auth/AdminRegister';
import InstituteRegister from './components/auth/InstituteRegister';
import StudentRegister from './components/auth/StudentRegister';
import CompanyRegister from './components/auth/CompanyRegister';
import AdminDashboard from './components/admin/AdminDashboard';
import ManageFaculties from './components/admin/ManageFaculties';
import InstituteManageFaculties from './components/institute/InstituteManageFaculties';
import InstituteDashboard from './components/institute/InstituteDashboard';
import StudentDashboard from './components/student/StudentDashboard';
import CompanyDashboard from './components/company/CompanyDashboard';
import EmailVerification from './components/auth/EmailVerification';
import { Toaster } from './components/ui/sonner';
import ManageCourses from './components/institute/ManageCourses';
import InstituteManageStudents from './components/institute/InstituteManageStudents';

function ProtectedRoute({ children, allowedRoles }: { children: React.ReactNode, allowedRoles: string[] }) {
  const { currentUser, userRole, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <Navigate to="/login" />;
  }

  if (!currentUser.emailVerified) {
    return <Navigate to="/verify-email" />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(userRole || '')) {
    return <Navigate to="/" />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register/admin" element={<AdminRegister />} />
      <Route path="/register/institute" element={<InstituteRegister />} />
      <Route path="/register/student" element={<StudentRegister />} />
      <Route path="/register/company" element={<CompanyRegister />} />
      <Route path="/verify-email" element={<EmailVerification />} />

      <Route
        path="/admin/*"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />



      <Route
        path="/institute/*"
        element={
          <ProtectedRoute allowedRoles={['institute']}>
            <InstituteDashboard />
          </ProtectedRoute>
        }
      />


      <Route
        path="/student/*"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <StudentDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/company/*"
        element={
          <ProtectedRoute allowedRoles={['company']}>
            <CompanyDashboard />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <AppRoutes />
        <Toaster />
      </AuthProvider>
    </Router>
  );
}