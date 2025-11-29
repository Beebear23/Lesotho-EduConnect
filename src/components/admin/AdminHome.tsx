import { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Building2, Users, Briefcase, FileText, Clock } from 'lucide-react';
import { useCollection, useCollectionCount } from '../../hooks/useFirestore';

export default function AdminHome() {
  const [stats, setStats] = useState({
    institutions: 0,
    students: 0,
    companies: 0,
    applications: 0,
    pendingInstitutions: 0,
    pendingCompanies: 0,
    activeJobs: 0,
    activeCourses: 0
  });
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribers: (() => void)[] = [];

    // Real-time listener for institutions
    const institutionsQuery = query(collection(db, 'users'), where('role', '==', 'institute'));
    const unsubInstitutions = onSnapshot(institutionsQuery, (snapshot) => {
      const pendingInst = snapshot.docs.filter(doc => doc.data().status === 'pending').length;
      setStats(prev => ({
        ...prev,
        institutions: snapshot.size,
        pendingInstitutions: pendingInst
      }));
    });
    unsubscribers.push(unsubInstitutions);

    // Real-time listener for students
    const studentsQuery = query(collection(db, 'users'), where('role', '==', 'student'));
    const unsubStudents = onSnapshot(studentsQuery, (snapshot) => {
      setStats(prev => ({ ...prev, students: snapshot.size }));
    });
    unsubscribers.push(unsubStudents);

    // Real-time listener for companies
    const companiesQuery = query(collection(db, 'users'), where('role', '==', 'company'));
    const unsubCompanies = onSnapshot(companiesQuery, (snapshot) => {
      const pendingComp = snapshot.docs.filter(doc => doc.data().status === 'pending').length;
      setStats(prev => ({
        ...prev,
        companies: snapshot.size,
        pendingCompanies: pendingComp
      }));
    });
    unsubscribers.push(unsubCompanies);

    // Real-time listener for applications
    const unsubApplications = onSnapshot(collection(db, 'applications'), (snapshot) => {
      setStats(prev => ({ ...prev, applications: snapshot.size }));
    });
    unsubscribers.push(unsubApplications);

    // Real-time listener for active jobs
    const jobsQuery = query(collection(db, 'jobs'), where('status', '==', 'active'));
    const unsubJobs = onSnapshot(jobsQuery, (snapshot) => {
      setStats(prev => ({ ...prev, activeJobs: snapshot.size }));
    });
    unsubscribers.push(unsubJobs);

    // Real-time listener for active courses
    const coursesQuery = query(collection(db, 'courses'), where('status', '==', 'active'));
    const unsubCourses = onSnapshot(coursesQuery, (snapshot) => {
      setStats(prev => ({ ...prev, activeCourses: snapshot.size }));
    });
    unsubscribers.push(unsubCourses);

    // Recent activity from users
    const usersQuery = query(collection(db, 'users'));
    const unsubUsers = onSnapshot(usersQuery, (snapshot) => {
      const recentUsers = snapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .sort((a: any, b: any) => {
          const dateA = new Date(a.createdAt || 0).getTime();
          const dateB = new Date(b.createdAt || 0).getTime();
          return dateB - dateA;
        })
        .slice(0, 5);
      
      setRecentActivity(recentUsers);
      setLoading(false);
    });
    unsubscribers.push(unsubUsers);

    return () => {
      unsubscribers.forEach(unsub => unsub());
    };
  }, []);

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
        <h1 className="mb-2 text-foreground">Admin Dashboard</h1>
        <p className="text-muted-foreground">Platform overview and management</p>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-border bg-card text-card-foreground">
          <CardHeader className="pb-3">
            <CardDescription className="text-muted-foreground">Total Institutions</CardDescription>
            <CardTitle className="text-2xl font-bold">{stats.institutions}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <Building2 className="h-8 w-8 text-primary" />
              {stats.pendingInstitutions > 0 && (
                <span className="text-sm text-orange-500">
                  {stats.pendingInstitutions} pending
                </span>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card text-card-foreground">
          <CardHeader className="pb-3">
            <CardDescription className="text-muted-foreground">Total Students</CardDescription>
            <CardTitle className="text-2xl font-bold">{stats.students}</CardTitle>
          </CardHeader>
          <CardContent>
            <Users className="h-8 w-8 text-blue-500" />
          </CardContent>
        </Card>

        <Card className="border-border bg-card text-card-foreground">
          <CardHeader className="pb-3">
            <CardDescription className="text-muted-foreground">Total Companies</CardDescription>
            <CardTitle className="text-2xl font-bold">{stats.companies}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <Briefcase className="h-8 w-8 text-green-500" />
              {stats.pendingCompanies > 0 && (
                <span className="text-sm text-orange-500">
                  {stats.pendingCompanies} pending
                </span>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card text-card-foreground">
          <CardHeader className="pb-3">
            <CardDescription className="text-muted-foreground">Total Applications</CardDescription>
            <CardTitle className="text-2xl font-bold">{stats.applications}</CardTitle>
          </CardHeader>
          <CardContent>
            <FileText className="h-8 w-8 text-orange-500" />
          </CardContent>
        </Card>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Card className="border-border bg-card text-card-foreground">
          <CardHeader>
            <CardTitle className="text-xl">Platform Statistics</CardTitle>
            <CardDescription className="text-muted-foreground">Current platform metrics</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                <FileText className="h-5 w-5 text-blue-500" />
                <div>
                  <p className="text-sm">Active Courses</p>
                  <p className="text-xs text-muted-foreground">{stats.activeCourses} courses available</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                <Briefcase className="h-5 w-5 text-green-500" />
                <div>
                  <p className="text-sm">Active Job Postings</p>
                  <p className="text-xs text-muted-foreground">{stats.activeJobs} jobs available</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                <Building2 className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm">Pending Approvals</p>
                  <p className="text-xs text-muted-foreground">
                    {stats.pendingInstitutions + stats.pendingCompanies} organizations awaiting approval
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card text-card-foreground">
          <CardHeader>
            <CardTitle className="text-xl">Recent Activity</CardTitle>
            <CardDescription className="text-muted-foreground">Latest user registrations</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentActivity.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No recent activity</p>
              ) : (
                recentActivity.map((user: any) => (
                  <div key={user.id} className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                    {user.role === 'student' && <Users className="h-5 w-5 text-blue-500" />}
                    {user.role === 'institute' && <Building2 className="h-5 w-5 text-primary" />}
                    {user.role === 'company' && <Briefcase className="h-5 w-5 text-green-500" />}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm truncate">
                        {user.role === 'student' && `${user.firstName} ${user.lastName}`}
                        {user.role === 'institute' && user.instituteName}
                        {user.role === 'company' && user.companyName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {user.role} • {user.status || 'pending'}
                      </p>
                    </div>
                    <Clock className="h-4 w-4 text-muted-foreground" />
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
