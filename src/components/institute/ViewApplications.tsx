import { useEffect, useState } from 'react';
import { collection, query, where, getDocs, doc, updateDoc, getDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Input } from '../ui/input';
import { FileText, Search, CheckCircle2, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Button } from '../ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../ui/dialog';
import { Label } from '../ui/label';

interface Student {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  highSchool: string;
  gradeAverage: number;
}

interface Application {
  id: string;
  studentId: string;
  courseId: string;
  status: 'pending' | 'admitted' | 'rejected' | 'waitlist';
  createdAt: string;
  // Enriched data
  studentName?: string;
  studentEmail?: string;
  studentPhone?: string;
  studentHighSchool?: string;
  studentGradeAverage?: number;
  courseName?: string;
  facultyName?: string;
  institutionName?: string;
}

export default function ViewApplications() {
  const { currentUser } = useAuth();
  const [applications, setApplications] = useState<Application[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);
  const [selectedApplication, setSelectedApplication] = useState<Application | null>(null);

  useEffect(() => {
    loadApplicationsAndStudents();
  }, [currentUser]);

  const loadApplicationsAndStudents = async () => {
    if (!currentUser) return;
    setLoading(true);

    try {
      // Fetch all students (to enrich application data) - FIXED
      const studentsQuery = query(collection(db, 'users'), where('role', '==', 'student'));
      const studentsSnapshot = await getDocs(studentsQuery);
      const studentsData: Student[] = studentsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Student[];
      setStudents(studentsData);

      // Fetch applications for the current institute
      const applicationsQuery = query(
        collection(db, 'applications'),
        where('instituteId', '==', currentUser.uid)
      );
      const applicationsSnapshot = await getDocs(applicationsQuery);
      let applicationsData: Application[] = applicationsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Application[];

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

        // FIXED: Fetch course by document ID
        try {
          const courseDocRef = doc(db, 'courses', app.courseId);
          const courseDoc = await getDoc(courseDocRef);
          if (courseDoc.exists()) {
            app.courseName = courseDoc.data().courseName;
            app.facultyName = courseDoc.data().facultyName;
          }
        } catch (error) {
          console.error('Error fetching course:', error);
        }
      }
      setApplications(applicationsData);

    } catch (error) {
      console.error('Error loading applications and students:', error);
      toast.error('Failed to load applications');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateApplicationStatus = async (applicationId: string, newStatus: 'pending' | 'admitted' | 'rejected' | 'waitlist') => {
    try {
      // If admitting, check if student is already admitted to another program in this institution
      if (newStatus === 'admitted') {
        const app = applications.find(a => a.id === applicationId);
        if (app?.studentId && currentUser) {
          // Check if student has any other admitted applications in this institution
          const studentApplicationsInThisInstitute = applications.filter(
            a => a.studentId === app.studentId && a.id !== applicationId && a.status === 'admitted'
          );

          if (studentApplicationsInThisInstitute.length > 0) {
            toast.error(
              `This student is already admitted to "${studentApplicationsInThisInstitute[0].courseName}". ` +
              `A student cannot be admitted to multiple programs in the same institution.`
            );
            return;
          }
        }
      }

      await updateDoc(doc(db, 'applications', applicationId), { status: newStatus });

      // If admitting, update student record with instituteId
      if (newStatus === 'admitted') {
        const app = applications.find(a => a.id === applicationId);
        if (app?.studentId && currentUser) {
          await updateDoc(doc(db, 'users', app.studentId), {
            instituteId: currentUser.uid,
            status: 'active'
          });
        }
      }

      toast.success(`Application status updated to ${newStatus}`);
      loadApplicationsAndStudents();
      if (selectedApplication) {
        setSelectedApplication(prev => prev ? { ...prev, status: newStatus } : null);
      }
    } catch (error) {
      console.error('Error updating application status:', error);
      toast.error('Failed to update application status');
    }
  };

  const filteredApplications = applications.filter(app => {
    const matchesSearch = (
      app.studentName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.studentEmail?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.courseName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.facultyName?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    const matchesStatus = filterStatus === 'all' || app.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
    </div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl mb-2 text-foreground">All Student Applications</h1>
        <p className="text-muted-foreground">Review and manage all applications submitted to your institution</p>
      </div>

      <Card className="border-border bg-card text-card-foreground">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by student name, email, course, or faculty..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-input-background border-border text-foreground"
              />
            </div>
            <Select onValueChange={(value) => setFilterStatus(value)} value={filterStatus}>
              <SelectTrigger className="w-[180px] bg-input-background border-border text-foreground">
                <SelectValue placeholder="Filter by Status" />
              </SelectTrigger>
              <SelectContent className="bg-card text-card-foreground border-border">
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="admitted">Admitted</SelectItem>
                <SelectItem value="waitlist">Waitlist</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4">
        {filteredApplications.length === 0 && !loading ? (
          <p className="text-center text-muted-foreground col-span-full">No applications found matching your criteria.</p>
        ) : (
          filteredApplications.map((app) => (
            <Card key={app.id} className="shadow-sm border-border bg-card text-card-foreground">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <FileText className="h-6 w-6 text-primary mt-1" />
                    <div>
                      <CardTitle className="text-lg">{app.studentName}</CardTitle>
                      <CardDescription className="text-muted-foreground">{app.courseName} ({app.facultyName})</CardDescription>
                    </div>
                  </div>
                  <Badge variant={
                    app.status === 'admitted' ? 'default' :
                      app.status === 'pending' ? 'secondary' :
                        app.status === 'waitlist' ? 'outline' :
                          'destructive'
                  }>
                    {app.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-4 mb-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Student Email</p>
                    <p className="font-medium text-foreground">{app.studentEmail}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Applied On</p>
                    <p className="font-medium text-foreground">{new Date(app.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Grade Average</p>
                    <p className="font-medium text-foreground">{app.studentGradeAverage}%</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">High School</p>
                    <p className="font-medium text-foreground">{app.studentHighSchool}</p>
                  </div>
                </div>
                <div className="flex gap-2 justify-end mt-4">
                  <Button size="sm" variant="secondary" onClick={() => {
                    setSelectedApplication(app);
                    setShowDetailsDialog(true);
                  }} className="bg-secondary text-secondary-foreground hover:bg-secondary/80">
                    View Details
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Application Details Dialog */}
      <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
        <DialogContent className="sm:max-w-[600px] bg-card text-card-foreground">
          <DialogHeader>
            <DialogTitle>Application Details</DialogTitle>
            <CardDescription className="text-muted-foreground">Review student application and manage status.</CardDescription>
          </DialogHeader>
          {selectedApplication && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 items-center gap-4">
                <Label className="text-right font-medium text-foreground">Student Name:</Label>
                <span className="text-left text-foreground">{selectedApplication.studentName}</span>
              </div>
              <div className="grid grid-cols-2 items-center gap-4">
                <Label className="text-right font-medium text-foreground">Email:</Label>
                <span className="text-left text-foreground">{selectedApplication.studentEmail}</span>
              </div>
              <div className="grid grid-cols-2 items-center gap-4">
                <Label className="text-right font-medium text-foreground">Phone:</Label>
                <span className="text-left text-foreground">{selectedApplication.studentPhone}</span>
              </div>
              <div className="grid grid-cols-2 items-center gap-4">
                <Label className="text-right font-medium text-foreground">High School:</Label>
                <span className="text-left text-foreground">{selectedApplication.studentHighSchool}</span>
              </div>
              <div className="grid grid-cols-2 items-center gap-4">
                <Label className="text-right font-medium text-foreground">Grade Average:</Label>
                <span className="text-left text-foreground">{selectedApplication.studentGradeAverage}%</span>
              </div>
              <div className="grid grid-cols-2 items-center gap-4">
                <Label className="text-right font-medium text-foreground">Applied Course:</Label>
                <span className="text-left text-foreground">{selectedApplication.courseName} ({selectedApplication.facultyName})</span>
              </div>
              <div className="grid grid-cols-2 items-center gap-4">
                <Label className="text-right font-medium text-foreground">Application Status:</Label>
                <Badge variant={
                  selectedApplication.status === 'admitted' ? 'default' :
                    selectedApplication.status === 'pending' ? 'secondary' :
                      selectedApplication.status === 'waitlist' ? 'outline' :
                        'destructive'
                }>
                  {selectedApplication.status}
                </Badge>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDetailsDialog(false)} className="border-border text-foreground hover:bg-accent">
              Close
            </Button>
            {selectedApplication?.status === 'pending' && (
              <>
                <Button onClick={() => handleUpdateApplicationStatus(selectedApplication.id, 'admitted')} className="bg-primary text-primary-foreground hover:bg-primary/90">
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Admit
                </Button>
                <Button variant="outline" onClick={() => handleUpdateApplicationStatus(selectedApplication.id, 'waitlist')} className="border-orange-500 text-orange-600 hover:bg-orange-50">
                  Waitlist
                </Button>
                <Button variant="destructive" onClick={() => handleUpdateApplicationStatus(selectedApplication.id, 'rejected')}>
                  <XCircle className="h-4 w-4 mr-2" />
                  Reject
                </Button>
              </>
            )}
            {selectedApplication?.status !== 'pending' && (
              <Button variant="secondary" onClick={() => handleUpdateApplicationStatus(selectedApplication?.id!, 'pending')} className="bg-secondary text-secondary-foreground hover:bg-secondary/80">
                Set to Pending
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}