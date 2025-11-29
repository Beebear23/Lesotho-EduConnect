import { useEffect, useState } from 'react';
import { collection, query, where, getDocs, doc, updateDoc, getDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { toast } from 'sonner';
import { CheckCircle2, XCircle } from 'lucide-react';

interface Student {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  highSchool: string;
  gradeAverage: number;
}

interface Course {
  id: string;
  courseName: string;
  facultyName: string;
}

interface Application {
  id: string;
  studentId: string;
  courseId: string;
  status: 'pending' | 'admitted' | 'rejected';
  createdAt: string;
  // Enriched data
  studentName?: string;
  studentEmail?: string;
  studentPhone?: string;
  studentHighSchool?: string;
  studentGradeAverage?: number;
  courseName?: string;
  facultyName?: string;
}

export default function Admissions() {
  const { currentUser } = useAuth();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPendingApplications();
  }, [currentUser]);

  const loadPendingApplications = async () => {
    if (!currentUser) return;

    try {
      // Fetch all students (to enrich application data) - FIXED
      const studentsQuery = query(collection(db, 'users'), where('role', '==', 'student'));
      const studentsSnapshot = await getDocs(studentsQuery);
      const studentsData: Student[] = studentsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Student[];

      // Fetch all courses (to enrich application data)
      const coursesSnapshot = await getDocs(collection(db, 'courses'));
      const coursesData: Course[] = coursesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Course[];

      const q = query(
        collection(db, 'applications'),
        where('instituteId', '==', currentUser.uid),
        where('status', '==', 'pending')
      );
      const snapshot = await getDocs(q);
      let applicationsData: Application[] = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Application[];

      // Enrich application data with student and course details
      for (const app of applicationsData) {
        const student = studentsData.find(s => s.id === app.studentId);
        if (student) {
          app.studentName = `${student.firstName} ${student.lastName}`;
          app.studentEmail = student.email;
          app.studentPhone = student.phone;
          app.studentHighSchool = student.highSchool;
          app.studentGradeAverage = student.gradeAverage;
        }

        const course = coursesData.find(c => c.id === app.courseId);
        if (course) {
          app.courseName = course.courseName;
          app.facultyName = course.facultyName;
        }
      }

      setApplications(applicationsData);
    } catch (error) {
      console.error('Error loading applications:', error);
      toast.error('Failed to load applications');
    } finally {
      setLoading(false);
    }
  };

  const handleAdmit = async (id: string) => {
    try {
      // Find the application
      const app = applications.find(a => a.id === id);
      
      // Update application status
      await updateDoc(doc(db, 'applications', id), {
        status: 'admitted',
        admittedAt: new Date().toISOString()
      });

      // Update student record with instituteId and set status to active
      if (app?.studentId && currentUser) {
        await updateDoc(doc(db, 'users', app.studentId), {
          instituteId: currentUser.uid,
          status: 'active'
        });
      }

      toast.success('Student admitted');
      loadPendingApplications();
    } catch (error) {
      console.error('Error admitting student:', error);
      toast.error('Failed to admit student');
    }
  };

  const handleReject = async (id: string) => {
    try {
      await updateDoc(doc(db, 'applications', id), {
        status: 'rejected',
        rejectedAt: new Date().toISOString()
      });
      toast.success('Application rejected');
      loadPendingApplications();
    } catch (error) {
      console.error('Error rejecting application:', error);
      toast.error('Failed to reject application');
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
    </div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl mb-2 text-foreground">Admissions</h1>
        <p className="text-muted-foreground">Process student admissions</p>
      </div>

      {applications.length === 0 ? (
        <Card className="border-border bg-card text-card-foreground">
          <CardContent className="text-center py-12">
            <p className="text-muted-foreground">No pending applications</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {applications.map((app) => (
            <Card key={app.id} className="shadow-sm border-border bg-card text-card-foreground">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg text-foreground">{app.studentName}</CardTitle>
                    <CardDescription className="text-muted-foreground">{app.courseName} ({app.facultyName})</CardDescription>
                  </div>
                  <Badge variant="secondary" className="bg-secondary text-secondary-foreground">Pending Review</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-3 gap-4 mb-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Email</p>
                    <p className="font-medium text-foreground">{app.studentEmail}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Phone</p>
                    <p className="font-medium text-foreground">{app.studentPhone}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Grade Average</p>
                    <p className="font-medium text-foreground">{app.studentGradeAverage}%</p>
                  </div>
                  <div className="col-span-full">
                    <p className="text-muted-foreground">High School</p>
                    <p className="font-medium text-foreground">{app.studentHighSchool}</p>
                  </div>
                  <div className="col-span-full">
                    <p className="text-muted-foreground">Applied On</p>
                    <p className="font-medium text-foreground">{new Date(app.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>

                <div className="flex gap-2 justify-end">
                  <Button onClick={() => handleAdmit(app.id)} className="bg-primary text-primary-foreground hover:bg-primary/90">
                    <CheckCircle2 className="h-4 w-4 mr-2" />
                    Admit
                  </Button>
                  <Button variant="destructive" onClick={() => handleReject(app.id)}>
                    <XCircle className="h-4 w-4 mr-2" />
                    Reject
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}