import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { GraduationCap, Building2, Briefcase, UserCog, ArrowRight, CheckCircle2 } from 'lucide-react';

export default function LandingPage() {
  const { currentUser, userRole } = useAuth();

  const getDashboardLink = () => {
    switch (userRole) {
      case 'admin':
        return '/admin';
      case 'institute':
        return '/institute';
      case 'student':
        return '/student';
      case 'company':
        return '/company';
      default:
        return '/login';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-8 w-8 text-blue-600" />
            <span className="text-xl">Lesotho EduConnect</span>
          </div>
          <div className="flex items-center gap-4">
            {currentUser ? (
              <Button asChild>
                <Link to={getDashboardLink()}>Go to Dashboard</Link>
              </Button>
            ) : (
              <>
                <Button variant="ghost" asChild>
                  <Link to="/login">Login</Link>
                </Button>
                <Button asChild>
                  <Link to="/register/student">Get Started</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-20 text-center">
        <h1 className="text-5xl mb-6 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
          Your Gateway to Education & Career Success in Lesotho
        </h1>
        <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
          Discover higher learning institutions, apply for courses, and connect with employment opportunities all in one platform.
        </p>
        {!currentUser && (
          <div className="flex items-center justify-center gap-4">
            <Button size="lg" asChild>
              <Link to="/register/student">
                Apply as Student <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link to="/login">Login</Link>
            </Button>
          </div>
        )}
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-16">
        <h2 className="text-3xl text-center mb-12">Platform Features</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="border-2 hover:border-blue-500 transition-colors">
            <CardHeader>
              <GraduationCap className="h-10 w-10 text-blue-600 mb-2" />
              <CardTitle>For Students</CardTitle>
              <CardDescription>
                Explore institutions, apply for courses, and track your academic journey
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
                  <span>Apply to multiple institutions</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
                  <span>Track admission status</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
                  <span>Access job opportunities</span>
                </li>
              </ul>
              <Button className="w-full mt-4" variant="outline" asChild>
                <Link to="/register/student">Register as Student</Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="border-2 hover:border-purple-500 transition-colors">
            <CardHeader>
              <Building2 className="h-10 w-10 text-purple-600 mb-2" />
              <CardTitle>For Institutions</CardTitle>
              <CardDescription>
                Manage courses, process applications, and admit students efficiently
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
                  <span>Manage courses & faculties</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
                  <span>Review applications</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
                  <span>Publish admissions</span>
                </li>
              </ul>
              <Button className="w-full mt-4" variant="outline" asChild>
                <Link to="/register/institute">Register Institution</Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="border-2 hover:border-green-500 transition-colors">
            <CardHeader>
              <Briefcase className="h-10 w-10 text-green-600 mb-2" />
              <CardTitle>For Companies</CardTitle>
              <CardDescription>
                Post jobs and connect with qualified graduates automatically
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
                  <span>Post job opportunities</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
                  <span>View qualified applicants</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
                  <span>Smart candidate matching</span>
                </li>
              </ul>
              <Button className="w-full mt-4" variant="outline" asChild>
                <Link to="/register/company">Register Company</Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="border-2 hover:border-orange-500 transition-colors">
            <CardHeader>
              <UserCog className="h-10 w-10 text-orange-600 mb-2" />
              <CardTitle>For Administrators</CardTitle>
              <CardDescription>
                Oversee the entire platform and manage all stakeholders
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
                  <span>Manage institutions</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
                  <span>Monitor user activity</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
                  <span>Generate reports</span>
                </li>
              </ul>
              <Button className="w-full mt-4" variant="outline" asChild>
                <Link to="/register/admin">Admin Access</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="container mx-auto px-4 py-16 bg-gradient-to-r from-blue-50 to-purple-50 rounded-3xl my-16">
        <h2 className="text-3xl text-center mb-12">How It Works</h2>
        <div className="grid md:grid-cols-3 gap-8">
          <div className="text-center">
            <div className="w-16 h-16 bg-blue-600 text-white rounded-full flex items-center justify-center text-2xl mx-auto mb-4">
              1
            </div>
            <h3 className="text-xl mb-2">Register & Verify</h3>
            <p className="text-gray-600">
              Create your account and verify your email to get started
            </p>
          </div>
          <div className="text-center">
            <div className="w-16 h-16 bg-purple-600 text-white rounded-full flex items-center justify-center text-2xl mx-auto mb-4">
              2
            </div>
            <h3 className="text-xl mb-2">Apply & Learn</h3>
            <p className="text-gray-600">
              Browse courses, apply to institutions, and pursue your education
            </p>
          </div>
          <div className="text-center">
            <div className="w-16 h-16 bg-green-600 text-white rounded-full flex items-center justify-center text-2xl mx-auto mb-4">
              3
            </div>
            <h3 className="text-xl mb-2">Connect & Work</h3>
            <p className="text-gray-600">
              Upload transcripts and connect with employment opportunities
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t bg-gray-50 mt-20">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center text-gray-600">
            <p>&copy; 2025 Lesotho EduConnect. All rights reserved.</p>
            <p className="mt-2">Empowering students and connecting talent with opportunity.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
