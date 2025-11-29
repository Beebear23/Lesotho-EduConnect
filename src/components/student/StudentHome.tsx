import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { FileText, Briefcase, CheckCircle2, Clock, XCircle, AlertCircle } from 'lucide-react';

export default function StudentHome() {
  const { userProfile, currentUser } = useAuth();
  const [stats, setStats] = useState({
    applications: 0,
    admitted: 0,
    pending: 0,
    rejected: 0,
    jobMatches: 0
  });
  const [recentApplications, setRecentApplications] = useState<any[]>([]);
  const [jobOpportunities, setJobOpportunities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, [currentUser]);

  const loadDashboardData = async () => {
    if (!currentUser) return;

    try {
      // Load applications
      const applicationsRef = collection(db, 'applications');
      const q = query(
        applicationsRef,
        where('studentId', '==', currentUser.uid)
      );
      const snapshot = await getDocs(q);
      const apps = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      // Sort by createdAt in memory
      apps.sort((a: any, b: any) => {
        const dateA = new Date(a.createdAt || 0).getTime();
        const dateB = new Date(b.createdAt || 0).getTime();
        return dateB - dateA;
      });

      // Get recent 5 applications
      setRecentApplications(apps.slice(0, 5));

      // Calculate stats
      setStats({
        applications: apps.length,
        admitted: apps.filter((app: any) => app.status === 'admitted').length,
        pending: apps.filter((app: any) => app.status === 'pending').length,
        rejected: apps.filter((app: any) => app.status === 'rejected').length,
        jobMatches: 0 // Will be calculated based on qualifications
      });

      // Load job opportunities (if graduated)
      if (userProfile?.graduated) {
        const jobsRef = collection(db, 'jobs');
        const jobsQuery = query(jobsRef, where('status', '==', 'active'));
        const jobsSnapshot = await getDocs(jobsQuery);
        const jobs = jobsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setJobOpportunities(jobs.slice(0, 3));
      }
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'admitted':
        return <CheckCircle2 className="h-5 w-5 text-green-600" />;
      case 'pending':
        return <Clock className="h-5 w-5 text-yellow-600" />;
      case 'rejected':
        return <XCircle className="h-5 w-5 text-red-600" />;
      default:
        return <AlertCircle className="h-5 w-5 text-gray-600" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: any = {
      admitted: 'default',
      pending: 'secondary',
      rejected: 'destructive',
      waitlist: 'outline'
    };
    return <Badge variant={variants[status] || 'secondary'}>{status}</Badge>;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl mb-2">
          Welcome, {userProfile?.firstName}!
        </h1>
        <p className="text-gray-600">Here's an overview of your academic journey</p>
      </div>

      {/* Stats Cards */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Total Applications</CardDescription>
            <CardTitle className="text-3xl">{stats.applications}</CardTitle>
          </CardHeader>
          <CardContent>
            <FileText className="h-8 w-8 text-blue-600" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Admitted</CardDescription>
            <CardTitle className="text-3xl text-green-600">{stats.admitted}</CardTitle>
          </CardHeader>
          <CardContent>
            <CheckCircle2 className="h-8 w-8 text-green-600" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Pending</CardDescription>
            <CardTitle className="text-3xl text-yellow-600">{stats.pending}</CardTitle>
          </CardHeader>
          <CardContent>
            <Clock className="h-8 w-8 text-yellow-600" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Job Matches</CardDescription>
            <CardTitle className="text-3xl text-purple-600">{stats.jobMatches}</CardTitle>
          </CardHeader>
          <CardContent>
            <Briefcase className="h-8 w-8 text-purple-600" />
          </CardContent>
        </Card>
      </div>

      {/* Recent Applications */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Recent Applications</CardTitle>
            <Button variant="outline" size="sm" asChild>
              <Link to="/student/applications">View All</Link>
            </Button>
          </div>
          <CardDescription>Track your course application status</CardDescription>
        </CardHeader>
        <CardContent>
          {recentApplications.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="h-12 w-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-600 mb-4">No applications yet</p>
              <Button asChild>
                <Link to="/student/browse">Browse Courses</Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {recentApplications.map((app) => (
                <div
                  key={app.id}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    {getStatusIcon(app.status)}
                    <div>
                      <p>{app.courseName}</p>
                      <p className="text-sm text-gray-600">{app.instituteName}</p>
                    </div>
                  </div>
                  {getStatusBadge(app.status)}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Job Opportunities (for graduates) */}
      {userProfile?.graduated && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Job Opportunities</CardTitle>
              <Button variant="outline" size="sm" asChild>
                <Link to="/student/jobs">View All</Link>
              </Button>
            </div>
            <CardDescription>Employment opportunities matching your profile</CardDescription>
          </CardHeader>
          <CardContent>
            {jobOpportunities.length === 0 ? (
              <div className="text-center py-8">
                <Briefcase className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-600">No job matches yet</p>
                <p className="text-sm text-gray-500 mt-2">
                  Upload your transcripts to get matched with opportunities
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {jobOpportunities.map((job) => (
                  <div
                    key={job.id}
                    className="p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-medium">{job.title}</h3>
                        <p className="text-sm text-gray-600">{job.companyName}</p>
                      </div>
                      <Badge>{job.type}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-3 gap-3">
            <Button className="h-auto py-4 flex-col" asChild>
              <Link to="/student/browse">
                <FileText className="h-6 w-6 mb-2" />
                Browse Courses
              </Link>
            </Button>
            <Button className="h-auto py-4 flex-col" variant="outline" asChild>
              <Link to="/student/documents">
                <FileText className="h-6 w-6 mb-2" />
                Upload Documents
              </Link>
            </Button>
            <Button className="h-auto py-4 flex-col" variant="outline" asChild>
              <Link to="/student/profile">
                <FileText className="h-6 w-6 mb-2" />
                Update Profile
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
