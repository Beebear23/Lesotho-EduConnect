import { Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../ui/button';
import { Building2, Briefcase, Users, FileText, LogOut, User } from 'lucide-react';
import CompanyHome from './CompanyHome';
import ManageJobs from './ManageJobs';
import ViewApplicants from './ViewApplicants';
import CompanyProfile from './CompanyProfile';

export default function CompanyDashboard() {
  const { logout, userProfile } = useAuth();
  const location = useLocation();

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  const navItems = [
    { path: '/company/home', label: 'Dashboard', icon: Building2 },
    { path: '/company/jobs', label: 'Manage Jobs', icon: Briefcase },
    { path: '/company/applicants', label: 'View Applicants', icon: Users },
    { path: '/company/profile', label: 'Profile', icon: User },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center gap-3">
              <Building2 className="h-8 w-8 text-green-500" />
              <div>
                <h1 className="text-foreground">
                  {userProfile?.companyName || 'Company Dashboard'}
                </h1>
                <p className="text-sm text-muted-foreground">
                  {userProfile?.status === 'active' ? 'Active Account' : 'Pending Approval'}
                </p>
              </div>
            </div>
            <Button variant="outline" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-card border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex gap-1 overflow-x-auto">
            {navItems.map(({ path, label, icon: Icon }) => (
              <Link
                key={path}
                to={path}
                className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-colors whitespace-nowrap ${
                  location.pathname === path
                    ? 'border-green-500 text-green-500'
                    : 'border-transparent text-muted-foreground hover:text-foreground hover:border-muted'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            ))}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Routes>
          <Route path="/" element={<Navigate to="/company/home" replace />} />
          <Route path="/home" element={<CompanyHome />} />
          <Route path="/jobs" element={<ManageJobs />} />
          <Route path="/applicants" element={<ViewApplicants />} />
          <Route path="/profile" element={<CompanyProfile />} />
        </Routes>
      </main>
    </div>
  );
}
