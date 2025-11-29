import { useState } from 'react';
import { Routes, Route, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../ui/button';
import { Sheet, SheetContent, SheetTrigger } from '../ui/sheet';
import { Building2, Home, BookOpen, FileText, Users, Settings, LogOut, Menu } from 'lucide-react';
import InstituteHome from './InstituteHome';
import ManageCourses from './ManageCourses';
import ViewApplications from './ViewApplications';
import Admissions from './Admissions';
import InstituteProfile from './InstituteProfile';
import InstituteManageStudents from './InstituteManageStudents';
import InstituteManageFaculties from './InstituteManageFaculties';
import { toast } from 'sonner';

export default function InstituteDashboard() {
  const { logout, userProfile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Logged out successfully');
      navigate('/');
    } catch (error) {
      toast.error('Failed to logout');
    }
  };

  const navItems = [
    { path: '/institute', icon: Home, label: 'Dashboard' },
    { path: '/institute/faculties', icon: Building2, label: 'Manage Faculties' },
    { path: '/institute/courses', icon: BookOpen, label: 'Manage Courses' },
    { path: '/institute/applications', icon: FileText, label: 'Applications' },
    { path: '/institute/admissions', icon: Users, label: 'Admissions' },
    { path: '/institute/students', icon: Users, label: 'Manage Students' },
    { path: '/institute/profile', icon: Settings, label: 'Profile' },
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-sidebar text-sidebar-foreground border-r border-sidebar-border">
      <div className="p-6 border-b border-sidebar-border">
        <div className="flex items-center gap-2 mb-2">
          <Building2 className="h-8 w-8 text-sidebar-primary" />
          <span className="text-xl font-semibold">Institute Portal</span>
        </div>
        <p className="text-sm text-sidebar-foreground/80">{userProfile?.instituteName}</p>
      </div>

      <nav className="flex-1 p-4">
        <ul className="space-y-2">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    isActive 
                      ? 'bg-sidebar-accent text-sidebar-accent-foreground' 
                      : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                  }`}
                >
                  <item.icon className="h-5 w-5 text-sidebar-primary" />
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="p-4 border-t border-sidebar-border">
        <Button
          variant="ghost"
          className="w-full justify-start text-sidebar-foreground hover:bg-destructive hover:text-destructive-foreground"
          onClick={handleLogout}
        >
          <LogOut className="h-5 w-5 mr-3 text-sidebar-primary" />
          Logout
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64">
        <SidebarContent />
      </aside>

      {/* Mobile Sheet */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <header className="lg:hidden bg-card border-b border-border p-4 flex items-center gap-4">
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon">
              <Menu className="h-6 w-6" />
            </Button>
          </SheetTrigger>
          <div className="flex items-center gap-2">
            <Building2 className="h-6 w-6 text-primary" />
            <span className="text-card-foreground">Institute Portal</span>
          </div>
        </header>

        <SheetContent side="left" className="p-0 w-64 bg-sidebar">
          <SidebarContent />
        </SheetContent>
      </Sheet>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <main className="flex-1 overflow-auto p-6">
          <Routes>
            <Route index element={<InstituteHome />} />
            <Route path="faculties" element={<InstituteManageFaculties />} />
            <Route path="faculties/:facultyId/courses" element={<ManageCourses />} />
            <Route path="courses" element={<ManageCourses />} />
            <Route path="applications" element={<ViewApplications />} />
            <Route path="admissions" element={<Admissions />} />
            <Route path="profile" element={<InstituteProfile />} />
            <Route path="students" element={<InstituteManageStudents />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}