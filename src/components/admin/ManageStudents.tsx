import { useEffect, useState } from 'react';
import { collection, getDocs, query, where, doc, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { Search, Users, CheckCircle2, XCircle, Award } from 'lucide-react';
import { toast } from 'sonner';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Button } from '../ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../ui/dialog';
import { Label } from '../ui/label';

interface Student {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  highSchool: string;
  gradeAverage: number;
  status: 'pending' | 'active' | 'suspended';
  qualificationScore?: number; // Admin-assigned score for job applications
}

interface Application {
  id: string;
  studentId: string;
  institutionId: string;
  facultyId: string;
  courseId: string;
  status: 'pending' | 'admitted' | 'rejected';
  // Add institution and course names for easier display
  institutionName?: string;
  courseName?: string;
  facultyName?: string;
}

export default function ManageStudents() {
  const [students, setStudents] = useState<Student[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [showScoreDialog, setShowScoreDialog] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [scoreInput, setScoreInput] = useState('');

  useEffect(() => {
    loadStudentsAndApplications();
  }, []);

  const loadStudentsAndApplications = async () => {
    setLoading(true);
    try {
      const studentsQuery = query(collection(db, 'users'), where('role', '==', 'student'));
      const studentsSnapshot = await getDocs(studentsQuery);
      const studentsData = studentsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Student[];
      setStudents(studentsData);

      const applicationsQuery = collection(db, 'applications');
      const applicationsSnapshot = await getDocs(applicationsQuery);
      let applicationsData = applicationsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Application[];

      // Enrich applications with institution and course names
      for (let i = 0; i < applicationsData.length; i++) {
        const app = applicationsData[i];
        const institutionDoc = await getDocs(query(collection(db, 'users'), where('id', '==', app.institutionId)));
        if (institutionDoc.docs.length > 0) {
          app.institutionName = institutionDoc.docs[0].data().instituteName;
        }
        const courseDoc = await getDocs(query(collection(db, 'courses'), where('id', '==', app.courseId)));
        if (courseDoc.docs.length > 0) {
          app.courseName = courseDoc.docs[0].data().name;
        }
        const facultyDoc = await getDocs(query(collection(db, 'faculties'), where('id', '==', app.facultyId)));
        if (facultyDoc.docs.length > 0) {
          app.facultyName = facultyDoc.docs[0].data().name;
        }
      }
      setApplications(applicationsData);

    } catch (error) {
      console.error('Error loading students and applications:', error);
      toast.error('Failed to load student data');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateApplicationStatus = async (applicationId: string, newStatus: 'pending' | 'admitted' | 'rejected') => {
    try {
      await updateDoc(doc(db, 'applications', applicationId), { status: newStatus });
      toast.success(`Application status updated to ${newStatus}`);
      loadStudentsAndApplications(); // Reload data to reflect changes
    } catch (error) {
      console.error('Error updating application status:', error);
      toast.error('Failed to update application status');
    }
  };

  const handleUpdateQualificationScore = async () => {
    if (!selectedStudent) return;

    const score = parseInt(scoreInput);
    if (isNaN(score) || score < 0 || score > 100) {
      toast.error('Score must be between 0 and 100');
      return;
    }

    try {
      await updateDoc(doc(db, 'users', selectedStudent.id), {
        qualificationScore: score
      });
      toast.success('Qualification score updated successfully!');
      setShowScoreDialog(false);
      setSelectedStudent(null);
      setScoreInput('');
      loadStudentsAndApplications();
    } catch (error) {
      console.error('Error updating score:', error);
      toast.error('Failed to update score');
    }
  };

  const openScoreDialog = (student: Student) => {
    setSelectedStudent(student);
    setScoreInput((student.qualificationScore || 0).toString());
    setShowScoreDialog(true);
  };

  const filteredStudents = students.filter(student =>
  (student.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    student.lastName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    student.email?.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const filteredApplications = applications.filter(app => {
    const student = students.find(s => s.id === app.studentId);
    const matchesSearch = student ?
      (student.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.lastName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.email?.toLowerCase().includes(searchTerm.toLowerCase())) : false;
    const matchesStatus = filterStatus === 'all' || app.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600"></div>
    </div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl mb-2 text-foreground">Manage Students & Admissions</h1>
        <p className="text-muted-foreground">View, monitor, and manage student accounts and applications</p>
      </div>

      <Card className="border-border bg-card text-card-foreground">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search students or applications..."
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
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <h2 className="text-2xl font-semibold mt-8 text-foreground">Student Accounts</h2>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredStudents.length === 0 && !loading ? (
          <p className="text-center text-muted-foreground col-span-full">No student accounts found matching your search.</p>
        ) : (
          filteredStudents.map((student) => (
            <Card key={student.id} className="border-border bg-card text-card-foreground">
              <CardHeader>
                <div className="flex items-start gap-3">
                  <Users className="h-6 w-6 text-primary" />
                  <div>
                    <CardTitle className="text-lg">{student.firstName} {student.lastName}</CardTitle>
                    <CardDescription className="text-muted-foreground">{student.email}</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <div>
                    <span className="text-muted-foreground">Phone: </span>
                    <span className="text-foreground">{student.phone}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Grade Average: </span>
                    <Badge>{student.gradeAverage}%</Badge>
                  </div>
                  <div>
                    <span className="text-muted-foreground">High School: </span>
                    <span className="text-foreground">{student.highSchool}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Job Qualification Score:</span>
                    <div className="flex items-center gap-2">
                      <Badge className="bg-blue-600">
                        {student.qualificationScore !== undefined ? student.qualificationScore : 'Not Set'}
                      </Badge>
                      <Button size="sm" variant="outline" onClick={() => openScoreDialog(student)}>
                        <Award className="h-3 w-3 mr-1" />
                        Set Score
                      </Button>
                    </div>
                  </div>
                  <Badge variant={student.status === 'active' ? 'default' : student.status === 'pending' ? 'secondary' : 'destructive'}>
                    Account: {student.status}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <h2 className="text-2xl font-semibold mt-8 text-foreground">Student Applications</h2>
      <div className="grid gap-4">
        {filteredApplications.length === 0 && !loading ? (
          <p className="text-center text-muted-foreground col-span-full">No student applications found matching your criteria.</p>
        ) : (
          filteredApplications.map((app) => {
            const student = students.find(s => s.id === app.studentId);
            if (!student) return null; // Should not happen if data is consistent
            return (
              <Card key={app.id} className="shadow-sm border-border bg-card text-card-foreground">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-foreground">{student.firstName} {student.lastName}</CardTitle>
                      <CardDescription className="text-muted-foreground">{student.email}</CardDescription>
                    </div>
                    <Badge variant={app.status === 'admitted' ? 'default' : app.status === 'pending' ? 'secondary' : 'destructive'}>
                      Application: {app.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-sm mb-4">
                    <p className="text-muted-foreground">Applied to:</p>
                    <p className="font-medium text-foreground">{app.courseName} at {app.institutionName} ({app.facultyName})</p>
                  </div>
                  <div className="flex gap-2 justify-end">
                    {app.status === 'pending' && (
                      <Button size="sm" onClick={() => handleUpdateApplicationStatus(app.id, 'admitted')} className="bg-primary text-primary-foreground hover:bg-primary/90">
                        <CheckCircle2 className="h-4 w-4 mr-2" />
                        Admit
                      </Button>
                    )}
                    {app.status === 'pending' && (
                      <Button size="sm" variant="outline" onClick={() => handleUpdateApplicationStatus(app.id, 'rejected')} className="border-destructive text-destructive hover:bg-destructive/10">
                        <XCircle className="h-4 w-4 mr-2" />
                        Reject
                      </Button>
                    )}
                    {app.status !== 'pending' && (
                      <Button size="sm" variant="secondary" onClick={() => handleUpdateApplicationStatus(app.id, 'pending')} className="bg-secondary text-secondary-foreground hover:bg-secondary/80">
                        Set to Pending
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Qualification Score Dialog */}
      <Dialog open={showScoreDialog} onOpenChange={setShowScoreDialog}>
        <DialogContent className="sm:max-w-[425px] bg-card text-card-foreground">
          <DialogHeader>
            <DialogTitle>Set Qualification Score</DialogTitle>
            <DialogDescription className="text-muted-foreground">
              {selectedStudent && `${selectedStudent.firstName} ${selectedStudent.lastName}`}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="score" className="text-right text-foreground">
                Score (0-100)
              </Label>
              <Input
                id="score"
                type="number"
                min="0"
                max="100"
                value={scoreInput}
                onChange={(e) => setScoreInput(e.target.value)}
                className="col-span-3 bg-input-background border-border text-foreground"
                placeholder="Enter score 0-100"
              />
            </div>
            <div className="text-sm text-muted-foreground">
              <p className="mb-2">Score determines job visibility:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>0-59: Student won't appear in job applications</li>
                <li>60-100: Student is eligible and will appear to companies</li>
              </ul>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowScoreDialog(false)} className="border-border text-foreground hover:bg-accent">
              Cancel
            </Button>
            <Button onClick={handleUpdateQualificationScore} className="bg-primary text-primary-foreground hover:bg-primary/90">
              Save Score
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
