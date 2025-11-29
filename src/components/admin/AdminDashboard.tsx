import { useState } from "react";
import { Routes, Route, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { Button } from "../ui/button";
import { Sheet, SheetContent, SheetTrigger } from "../ui/sheet";
import { UserCog, Home, Building2, Users, Briefcase, BarChart3, LogOut, Menu } from "lucide-react";
import AdminHome from "./AdminHome";
import ManageInstitutions from "./ManageInstitutions";
import ManageFaculties from "./ManageFaculties";
import ManageStudents from "./ManageStudents";
import ManageCompanies from "./ManageCompanies";
import Reports from "./Reports";
import { toast } from "sonner";

export default function AdminDashboard() {
  const { logout, userProfile } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      toast.success("Logged out successfully");
      navigate("/");
    } catch {
      toast.error("Failed to logout");
    }
  };

  const navItems = [
    { path: "/admin", icon: Home, label: "Dashboard" },
    { path: "/admin/institutions", icon: Building2, label: "Institutions" },
    { path: "/admin/students", icon: Users, label: "Students" },
    { path: "/admin/companies", icon: Briefcase, label: "Companies" },
    { path: "/admin/reports", icon: BarChart3, label: "Reports" },
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-gray-200">
      {/* Purple Admin Header */}
      <div className="p-6 bg-purple-600 text-white">
        <div className="flex items-center gap-2 mb-2">
          <UserCog className="h-8 w-8 text-white" />
          <span className="text-xl font-semibold">Admin Portal</span>
        </div>
        <p className="text-sm text-purple-100">
          {userProfile?.firstName} {userProfile?.lastName}
        </p>
      </div>

      <nav className="flex-1 p-4">
        <ul className="space-y-2">
          {navItems.map((item) => (
            <li key={item.path}>
              <Link
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-purple-50 hover:text-purple-700 transition-colors"
              >
                <item.icon className="h-5 w-5 text-purple-600" />
                <span>{item.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="p-4 border-t border-gray-200">
        <Button
          variant="ghost"
          className="w-full justify-start text-gray-700 hover:bg-red-50 hover:text-red-600"
          onClick={handleLogout}
        >
          <LogOut className="h-5 w-5 mr-3" />
          Logout
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-64">
        <SidebarContent />
      </aside>

      {/* Mobile sheet */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="lg:hidden m-4">
            <Menu className="h-6 w-6" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="p-0 w-64 bg-white">
          <SidebarContent />
        </SheetContent>
      </Sheet>

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Mobile header */}
        <header className="lg:hidden bg-purple-600 text-white p-4 flex items-center gap-4">
          <UserCog className="h-6 w-6 text-white" />
          <span>Admin Portal</span>
        </header>

        <main className="flex-1 overflow-auto p-6">
          <Routes>
            <Route index element={<AdminHome />} />
            <Route path="institutions/*" element={<ManageInstitutions />} />
            <Route path="institutions/:institutionId/faculties" element={<ManageFaculties />} />
            <Route path="students" element={<ManageStudents />} />
            <Route path="companies" element={<ManageCompanies />} />
            <Route path="reports" element={<Reports />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
