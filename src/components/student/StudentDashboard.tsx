import { useState, useEffect } from 'react';
import { Routes, Route, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../ui/button';
import { Sheet, SheetContent, SheetTrigger } from '../ui/sheet';
import { Badge } from '../ui/badge';
import { GraduationCap, Home, FileText, Briefcase, Upload, User, LogOut, Menu, Bell } from 'lucide-react';
import StudentHome from './StudentHome';
import BrowseCourses from './BrowseCourses';
import MyApplications from './MyApplications';
import JobOpportunities from './JobOpportunities';
import UploadDocuments from './UploadDocuments';
import StudentProfile from './StudentProfile';
import StudentNotifications from './StudentNotifications';
import { toast } from 'sonner';
import { getUnreadCount } from '../../utils/notifications';

export default function StudentDashboard() {
  const { logout, userProfile, currentUser } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const loadUnreadCount = async () => {
      if (currentUser) {
        const count = await getUnreadCount(currentUser.uid);
        setUnreadCount(count);
      }
    };
    loadUnreadCount();
    // Refresh count every 30 seconds
    const interval = setInterval(loadUnreadCount, 30000);
    return () => clearInterval(interval);
  }, [currentUser]);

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
    { path: '/student', icon: Home, label: 'Home' },
    { path: '/student/browse', icon: FileText, label: 'Browse Courses' },
    { path: '/student/applications', icon: FileText, label: 'My Applications' },
    { path: '/student/notifications', icon: Bell, label: 'Notifications', badge: unreadCount },
    { path: '/student/jobs', icon: Briefcase, label: 'Job Opportunities' },
    { path: '/student/documents', icon: Upload, label: 'Documents' },
    { path: '/student/profile', icon: User, label: 'Profile' },
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="p-6 border-b">
        <div className="flex items-center gap-2 mb-2">
          <GraduationCap className="h-8 w-8 text-blue-600" />
          <span className="text-xl">Student Portal</span>
        </div>
        <p className="text-sm text-gray-600">
          {userProfile?.firstName} {userProfile?.lastName}
        </p>
        {userProfile?.isGraduated && userProfile?.graduationDate && (
          <p className="text-xs text-green-600 mt-1">
            Graduated: {new Date(userProfile.graduationDate).toLocaleDateString()}
          </p>
        )}
        {!userProfile?.isGraduated && (
          <p className="text-xs text-gray-500 mt-1">
            Enrolled
          </p>
        )}
      </div>

      <nav className="flex-1 p-4">
        <ul className="space-y-2">
          {navItems.map((item) => (
            <li key={item.path}>
              <Link
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-blue-50 transition-colors relative"
              >
                <item.icon className="h-5 w-5" />
                <span>{item.label}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <Badge className="ml-auto bg-red-500 text-white">{item.badge}</Badge>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="p-4 border-t">
        <Button
          variant="ghost"
          className="w-full justify-start"
          onClick={handleLogout}
        >
          <LogOut className="h-5 w-5 mr-3" />
          Logout
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 bg-white border-r">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        {/* Mobile Header — moved INSIDE Sheet */}
        <header className="lg:hidden bg-white border-b p-4 flex items-center gap-4">
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon">
              <Menu className="h-6 w-6" />
            </Button>
          </SheetTrigger>

          <div className="flex items-center gap-2">
            <GraduationCap className="h-6 w-6 text-blue-600" />
            <span>Student Portal</span>
          </div>
        </header>

        <SheetContent side="left" className="p-0 w-64">
          <SidebarContent />
        </SheetContent>
      </Sheet>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Desktop header stays empty */}
        <header className="hidden lg:block" />

        {/* Page Content */}
        <main className="flex-1 overflow-auto p-6">
          <Routes>
            <Route index element={<StudentHome />} />
            <Route path="browse" element={<BrowseCourses />} />
            <Route path="applications" element={<MyApplications />} />
            <Route path="notifications" element={<StudentNotifications />} />
            <Route path="jobs" element={<JobOpportunities />} />
            <Route path="documents" element={<UploadDocuments />} />
            <Route path="profile" element={<StudentProfile />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
