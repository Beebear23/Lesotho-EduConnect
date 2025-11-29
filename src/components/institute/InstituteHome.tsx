import { useEffect, useState } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { BookOpen, FileText, Users, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../ui/button';

export default function InstituteHome() {
  const { currentUser, userProfile } = useAuth();
  const [stats, setStats] = useState({
    courses: 0,
    applications: 0,
    admitted: 0,
    pending: 0,
    rejected: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, [currentUser]);

  const loadStats = async () => {
    if (!currentUser) return;

    try {
      const coursesQuery = query(collection(db, 'courses'), where('instituteId', '==', currentUser.uid));
      const coursesSnap = await getDocs(coursesQuery);

      const appsQuery = query(collection(db, 'applications'), where('instituteId', '==', currentUser.uid));
      const appsSnap = await getDocs(appsQuery);
      const apps = appsSnap.docs.map(doc => doc.data());

      setStats({
        courses: coursesSnap.size,
        applications: appsSnap.size,
        admitted: apps.filter(app => app.status === 'admitted').length,
        pending: apps.filter(app => app.status === 'pending').length,
        rejected: apps.filter(app => app.status === 'rejected').length,
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (userProfile?.status === 'pending') {
    return (
      <div className="space-y-6">
        <Card className="border-yellow-200 bg-yellow-50">
          <CardHeader>
            <CardTitle className="text-yellow-900">Pending Approval</CardTitle>
            <CardDescription className="text-yellow-700">
              Your institution registration is pending admin approval. You will be notified once approved.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (loading) {
    return <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
    </div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl mb-2 text-foreground">Welcome, {userProfile?.instituteName}!</h1>
        <p className="text-muted-foreground">Institution dashboard overview</p>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-border bg-card text-card-foreground">
          <CardHeader className="pb-3">
            <CardDescription className="text-muted-foreground">Total Courses</CardDescription>
            <CardTitle className="text-3xl">{stats.courses}</CardTitle>
          </CardHeader>
          <CardContent>
            <BookOpen className="h-8 w-8 text-primary" />
          </CardContent>
        </Card>

        <Card className="border-border bg-card text-card-foreground">
          <CardHeader className="pb-3">
            <CardDescription className="text-muted-foreground">Total Applications</CardDescription>
            <CardTitle className="text-3xl">{stats.applications}</CardTitle>
          </CardHeader>
          <CardContent>
            <FileText className="h-8 w-8 text-primary" />
          </CardContent>
        </Card>

        <Card className="border-border bg-card text-card-foreground">
          <CardHeader className="pb-3">
            <CardDescription className="text-muted-foreground">Admitted Students</CardDescription>
            <CardTitle className="text-3xl text-green-500">{stats.admitted}</CardTitle>
          </CardHeader>
          <CardContent>
            <CheckCircle2 className="h-8 w-8 text-green-500" />
          </CardContent>
        </Card>

        <Card className="border-border bg-card text-card-foreground">
          <CardHeader className="pb-3">
            <CardDescription className="text-muted-foreground">Pending Review</CardDescription>
            <CardTitle className="text-3xl text-orange-500">{stats.pending}</CardTitle>
          </CardHeader>
          <CardContent>
            <Users className="h-8 w-8 text-orange-500" />
          </CardContent>
        </Card>
      </div>

      <Card className="border-border bg-card text-card-foreground">
        <CardHeader>
          <CardTitle className="text-xl">Admission Statistics</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between items-center p-3 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground">Total Applications</p>
            <span className="text-foreground font-medium">{stats.applications}</span>
          </div>
          <div className="flex justify-between items-center p-3 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground">Admitted Students</p>
            <span className="text-green-500 font-medium">{stats.admitted}</span>
          </div>
          <div className="flex justify-between items-center p-3 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground">Pending Review</p>
            <span className="text-orange-500 font-medium">{stats.pending}</span>
          </div>
          <div className="flex justify-between items-center p-3 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground">Rejected Applications</p>
            <span className="text-destructive font-medium">{stats.rejected}</span>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border bg-card text-card-foreground">
        <CardHeader>
          <CardTitle className="text-xl">Quick Actions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <Button asChild variant="ghost" className="w-full justify-start text-foreground hover:bg-accent">
            <Link to="/institute/faculties">
              Add/Manage Faculties
            </Link>
          </Button>
          <Button asChild variant="ghost" className="w-full justify-start text-foreground hover:bg-accent">
            <Link to="/institute/courses">
              Add/Manage Courses
            </Link>
          </Button>
          <Button asChild variant="ghost" className="w-full justify-start text-foreground hover:bg-accent">
            <Link to="/institute/applications">
              Review All Applications
            </Link>
          </Button>
          <Button asChild variant="ghost" className="w-full justify-start text-foreground hover:bg-accent">
            <Link to="/institute/admissions">
              Process Pending Admissions
            </Link>
          </Button>
          <Button asChild variant="ghost" className="w-full justify-start text-foreground hover:bg-accent">
            <Link to="/institute/students">
              Manage Students
            </Link>
          </Button>
          <Button asChild variant="ghost" className="w-full justify-start text-foreground hover:bg-accent">
            <Link to="/institute/profile">
              Update Institution Profile
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
