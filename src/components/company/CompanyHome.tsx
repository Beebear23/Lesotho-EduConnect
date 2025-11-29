import { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Briefcase, Users, CheckCircle2, Clock, FileText } from 'lucide-react';

export default function CompanyHome() {
  const { currentUser } = useAuth();
  const [stats, setStats] = useState({
    totalJobs: 0,
    activeJobs: 0,
    totalApplications: 0,
    pendingApplications: 0,
    acceptedApplications: 0
  });
  const [recentApplications, setRecentApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser) return;

    const unsubscribers: (() => void)[] = [];

    // Real-time listener for jobs
    const jobsQuery = query(collection(db, 'jobs'), where('companyId', '==', currentUser.uid));
    const unsubJobs = onSnapshot(jobsQuery, (snapshot) => {
      const activeJobs = snapshot.docs.filter(doc => doc.data().status === 'active').length;
      setStats(prev => ({
        ...prev,
        totalJobs: snapshot.size,
        activeJobs
      }));
    });
    unsubscribers.push(unsubJobs);

    // Real-time listener for job applications
    const applicationsQuery = query(
      collection(db, 'jobApplications'),
      where('companyId', '==', currentUser.uid)
    );
    const unsubApplications = onSnapshot(applicationsQuery, (snapshot) => {
      const applications = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));

      const pending = applications.filter((app: any) => app.status === 'pending').length;
      const accepted = applications.filter((app: any) => app.status === 'accepted').length;

      setStats(prev => ({
        ...prev,
        totalApplications: snapshot.size,
        pendingApplications: pending,
        acceptedApplications: accepted
      }));

      // Get recent applications
      const recent = applications
        .sort((a: any, b: any) => {
          const dateA = new Date(a.createdAt || 0).getTime();
          const dateB = new Date(b.createdAt || 0).getTime();
          return dateB - dateA;
        })
        .slice(0, 5);
      
      setRecentApplications(recent);
      setLoading(false);
    });
    unsubscribers.push(unsubApplications);

    return () => {
      unsubscribers.forEach(unsub => unsub());
    };
  }, [currentUser]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="mb-2">Company Dashboard</h1>
        <p className="text-muted-foreground">Manage job postings and review applicants</p>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-border bg-card">
          <CardHeader className="pb-3">
            <CardDescription>Total Job Postings</CardDescription>
            <CardTitle>{stats.totalJobs}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <Briefcase className="h-8 w-8 text-green-500" />
              <span className="text-sm text-muted-foreground">
                {stats.activeJobs} active
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader className="pb-3">
            <CardDescription>Total Applications</CardDescription>
            <CardTitle>{stats.totalApplications}</CardTitle>
          </CardHeader>
          <CardContent>
            <Users className="h-8 w-8 text-blue-500" />
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader className="pb-3">
            <CardDescription>Pending Review</CardDescription>
            <CardTitle>{stats.pendingApplications}</CardTitle>
          </CardHeader>
          <CardContent>
            <Clock className="h-8 w-8 text-orange-500" />
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader className="pb-3">
            <CardDescription>Accepted</CardDescription>
            <CardTitle>{stats.acceptedApplications}</CardTitle>
          </CardHeader>
          <CardContent>
            <CheckCircle2 className="h-8 w-8 text-green-500" />
          </CardContent>
        </Card>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle>Recent Applications</CardTitle>
            <CardDescription>Latest job applications received</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentApplications.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No applications yet
                </p>
              ) : (
                recentApplications.map((application: any) => (
                  <div key={application.id} className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                    <Users className="h-5 w-5 text-blue-500" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm truncate">{application.studentName}</p>
                      <p className="text-xs text-muted-foreground">
                        {application.jobTitle} • {application.status}
                      </p>
                    </div>
                    <FileText className="h-4 w-4 text-muted-foreground" />
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Common tasks</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <button className="w-full p-3 text-left hover:bg-muted rounded-lg transition-colors">
              Post a new job opening
            </button>
            <button className="w-full p-3 text-left hover:bg-muted rounded-lg transition-colors">
              Review pending applications
            </button>
            <button className="w-full p-3 text-left hover:bg-muted rounded-lg transition-colors">
              Update company profile
            </button>
            <button className="w-full p-3 text-left hover:bg-muted rounded-lg transition-colors">
              View accepted candidates
            </button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
