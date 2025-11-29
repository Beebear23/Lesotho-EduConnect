import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { BarChart3, Download } from 'lucide-react';
import { useEffect, useState } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { toast } from 'sonner';
import { Badge } from '../ui/badge';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface UserData {
  id: string;
  createdAt: string;
  role: string;
}

export default function Reports() {
  const [studentRegistrations, setStudentRegistrations] = useState<number[]>([]);
  const [applicationStats, setApplicationStats] = useState<{ pending: number, admitted: number, rejected: number }>({ pending: 0, admitted: 0, rejected: 0 });
  const [employmentStats, setEmploymentStats] = useState({ totalJobs: 0, activeJobs: 0, applications: 0 });
  const [institutionPerformance, setInstitutionPerformance] = useState({ totalInstitutions: 0, activeInstitutions: 0, pendingInstitutions: 0 });

  useEffect(() => {
    fetchReportsData();
  }, []);

  const fetchReportsData = async () => {
    try {
      // Student Registration Report
      const usersSnapshot = await getDocs(collection(db, 'users'));
      const usersData: UserData[] = usersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as UserData[];

      const studentRegCounts = Array(12).fill(0);
      const currentYear = new Date().getFullYear();

      usersData.filter(user => user.role === 'student' && user.createdAt).forEach(student => {
        const createdAtDate = new Date(student.createdAt);
        if (createdAtDate.getFullYear() === currentYear) {
          const month = createdAtDate.getMonth();
          studentRegCounts[month]++;
        }
      });
      setStudentRegistrations(studentRegCounts);

      // Application Statistics
      const applicationsSnapshot = await getDocs(collection(db, 'applications'));
      let pending = 0, admitted = 0, rejected = 0;
      applicationsSnapshot.docs.forEach(doc => {
        const status = doc.data().status;
        if (status === 'pending') pending++;
        else if (status === 'admitted') admitted++;
        else if (status === 'rejected') rejected++;
      });
      setApplicationStats({ pending, admitted, rejected });

      // Employment Report
      const jobsSnapshot = await getDocs(collection(db, 'jobs'));
      const activeJobs = jobsSnapshot.docs.filter(doc => doc.data().status === 'active').length;
      setEmploymentStats({ totalJobs: jobsSnapshot.size, activeJobs, applications: 0 }); // Applications need to be fetched separately if needed

      // Institution Performance
      const institutionsSnapshot = await getDocs(query(collection(db, 'users'), where('role', '==', 'institute')));
      const activeInstitutions = institutionsSnapshot.docs.filter(doc => doc.data().status === 'active').length;
      const pendingInstitutions = institutionsSnapshot.docs.filter(doc => doc.data().status === 'pending').length;
      setInstitutionPerformance({ totalInstitutions: institutionsSnapshot.size, activeInstitutions, pendingInstitutions });

    } catch (error) {
      console.error('Error fetching reports data:', error);
      toast.error('Failed to load reports data');
    }
  };

  const generateDownload = (data: any[], filename: string) => {
    const jsonStr = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(`${filename} generated and downloaded!`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl mb-2 text-foreground">Reports & Analytics</h1>
        <p className="text-muted-foreground">Generate system reports and view analytics</p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Card className="border-border bg-card text-card-foreground">
          <CardHeader>
            <div className="flex items-center gap-3">
              <BarChart3 className="h-6 w-6 text-primary" />
              <div>
                <CardTitle className="text-lg">Student Registration Report</CardTitle>
                <CardDescription className="text-muted-foreground">Monthly student registration trends for {new Date().getFullYear()}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={studentRegistrations.map((count, index) => ({
                month: new Date(0, index).toLocaleString('default', { month: 'short' }),
                registrations: count
              }))}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="registrations" stroke="#3b82f6" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
            <div className="mt-4">
              <Button onClick={() => generateDownload(studentRegistrations.map((count, index) => ({ month: new Date(0, index).toLocaleString('default', { month: 'long' }), count })), `student_registrations_${new Date().getFullYear()}.json`)} className="bg-primary text-primary-foreground hover:bg-primary/90">
                <Download className="h-4 w-4 mr-2" />
                Download Report
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card text-card-foreground">
          <CardHeader>
            <div className="flex items-center gap-3">
              <BarChart3 className="h-6 w-6 text-primary" />
              <div>
                <CardTitle className="text-lg">Application Statistics</CardTitle>
                <CardDescription className="text-muted-foreground">Course application analytics</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={[
                    { name: 'Pending', value: applicationStats.pending, color: '#94a3b8' },
                    { name: 'Admitted', value: applicationStats.admitted, color: '#22c55e' },
                    { name: 'Rejected', value: applicationStats.rejected, color: '#ef4444' }
                  ]}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {[
                    { name: 'Pending', value: applicationStats.pending, color: '#94a3b8' },
                    { name: 'Admitted', value: applicationStats.admitted, color: '#22c55e' },
                    { name: 'Rejected', value: applicationStats.rejected, color: '#ef4444' }
                  ].map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
            <div className="mt-4">
              <Button onClick={() => generateDownload([applicationStats], 'application_statistics.json')} className="bg-primary text-primary-foreground hover:bg-primary/90">
                <Download className="h-4 w-4 mr-2" />
                Download Report
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card text-card-foreground">
          <CardHeader>
            <div className="flex items-center gap-3">
              <BarChart3 className="h-6 w-6 text-primary" />
              <div>
                <CardTitle className="text-lg">Employment Report</CardTitle>
                <CardDescription className="text-muted-foreground">Job posting and application statistics</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={[
                { name: 'Total Jobs', value: employmentStats.totalJobs },
                { name: 'Active Jobs', value: employmentStats.activeJobs }
              ]}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="value" fill="#10b981" />
              </BarChart>
            </ResponsiveContainer>
            <div className="mt-4">
              <Button onClick={() => generateDownload([employmentStats], 'employment_report.json')} className="bg-primary text-primary-foreground hover:bg-primary/90">
                <Download className="h-4 w-4 mr-2" />
                Download Report
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card text-card-foreground">
          <CardHeader>
            <div className="flex items-center gap-3">
              <BarChart3 className="h-6 w-6 text-primary" />
              <div>
                <CardTitle className="text-lg">Institution Performance</CardTitle>
                <CardDescription className="text-muted-foreground">Admission and enrollment metrics</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={[
                { name: 'Total', value: institutionPerformance.totalInstitutions },
                { name: 'Active', value: institutionPerformance.activeInstitutions },
                { name: 'Pending', value: institutionPerformance.pendingInstitutions }
              ]}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="value" fill="#8b5cf6" />
              </BarChart>
            </ResponsiveContainer>
            <div className="mt-4">
              <Button onClick={() => generateDownload([institutionPerformance], 'institution_performance_report.json')} className="bg-primary text-primary-foreground hover:bg-primary/90">
                <Download className="h-4 w-4 mr-2" />
                Download Report
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
