import React, { useEffect, useState } from 'react';
import { collection, query, where, getDocs, doc, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { toast } from 'sonner';
import { Search, Users, GraduationCap, CalendarDays } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../ui/dialog';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';

interface Student {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  highSchool: string;
  gradeAverage: number;
  status: 'pending' | 'active' | 'suspended';
  isGraduated: boolean;
  graduationDate?: string; // Optional, only if graduated
}

export default function InstituteManageStudents() {
  const { currentUser } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [showGraduateDialog, setShowGraduateDialog] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [graduationDate, setGraduationDate] = useState('');

  useEffect(() => {
    if (currentUser) {
      loadStudents(currentUser.uid);
    }
  }, [currentUser]);

  const loadStudents = async (instituteId: string) => {
    setLoading(true);
    try {
      const q = query(collection(db, 'users'), where('role', '==', 'student'));
      const snapshot = await getDocs(q);
      setStudents(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Student[]);
    } catch (error) {
      console.error('Error loading students:', error);
      toast.error('Failed to load students');
    } finally {
      setLoading(false);
    }
  };

  const handleGraduateStudent = async () => {
    if (!selectedStudent || !graduationDate) {
      toast.error('Please select a student and a graduation date.');
      return;
    }

    try {
      await updateDoc(doc(db, 'users', selectedStudent.id), {
        isGraduated: true,
        graduationDate: graduationDate,
        status: 'graduated', // Optionally set a 'graduated' status
      });
      toast.success(`${selectedStudent.firstName} ${selectedStudent.lastName} has been graduated!`);
      setShowGraduateDialog(false);
      setGraduationDate('');
      loadStudents(currentUser?.uid!); // Reload students
    } catch (error) {
      console.error('Error graduating student:', error);
      toast.error('Failed to graduate student');
    }
  };

  const filteredStudents = students.filter(student => {
    const matchesSearch = (
      student.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.lastName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.email?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    const matchesStatus = filterStatus === 'all' || (filterStatus === 'graduated' ? student.isGraduated : !student.isGraduated);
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
        <h1 className="text-3xl mb-2 text-foreground">Manage Students</h1>
        <p className="text-muted-foreground">View and manage student records, including graduation status</p>
      </div>

      <Card className="border-border bg-card text-card-foreground">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search students..."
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
                <SelectItem value="all">All Students</SelectItem>
                <SelectItem value="enrolled">Enrolled</SelectItem>
                <SelectItem value="graduated">Graduated</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredStudents.length === 0 && !loading ? (
          <p className="text-center text-muted-foreground col-span-full">No students found matching your criteria.</p>
        ) : (
          filteredStudents.map((student) => (
            <Card key={student.id} className="shadow-sm border-border bg-card text-card-foreground">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <Users className="h-6 w-6 text-primary mt-1" />
                    <div>
                      <CardTitle className="text-lg">{student.firstName} {student.lastName}</CardTitle>
                      <CardDescription className="text-muted-foreground">{student.email}</CardDescription>
                    </div>
                  </div>
                  <Badge variant={student.isGraduated ? 'default' : 'secondary'}>
                    {student.isGraduated ? 'Graduated' : 'Enrolled'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-4 mb-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Phone</p>
                    <p className="font-medium text-foreground">{student.phone}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">High School</p>
                    <p className="font-medium text-foreground">{student.highSchool}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Grade Average</p>
                    <p className="font-medium text-foreground">{student.gradeAverage}%</p>
                  </div>
                  {student.isGraduated && student.graduationDate && (
                    <div>
                      <p className="text-muted-foreground">Graduation Date</p>
                      <p className="font-medium text-foreground">{new Date(student.graduationDate).toLocaleDateString()}</p>
                    </div>
                  )}
                </div>
                {!student.isGraduated && (
                  <div className="flex justify-end">
                    <Button size="sm" onClick={() => {
                      setSelectedStudent(student);
                      setShowGraduateDialog(true);
                    }} className="bg-primary text-primary-foreground hover:bg-primary/90">
                      <GraduationCap className="h-4 w-4 mr-2" />
                      Graduate Student
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Graduate Student Dialog */}
      <Dialog open={showGraduateDialog} onOpenChange={setShowGraduateDialog}>
        <DialogContent className="sm:max-w-[425px] bg-card text-card-foreground">
          <DialogHeader>
            <DialogTitle>Graduate Student</DialogTitle>
            <CardDescription className="text-muted-foreground">Confirm graduation and set the graduation date for {selectedStudent?.firstName} {selectedStudent?.lastName}.</CardDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="graduationDate" className="text-foreground">Graduation Date</Label>
              <Input
                id="graduationDate"
                type="date"
                value={graduationDate}
                onChange={(e) => setGraduationDate(e.target.value)}
                className="bg-input-background border-border text-foreground"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowGraduateDialog(false)} className="border-border text-foreground hover:bg-accent">Cancel</Button>
            <Button onClick={handleGraduateStudent} disabled={!graduationDate} className="bg-primary text-primary-foreground hover:bg-primary/90">
              <GraduationCap className="h-4 w-4 mr-2" />
              Confirm Graduation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
