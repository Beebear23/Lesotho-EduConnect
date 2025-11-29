import { useEffect, useState } from 'react';
import { collection, getDocs, query, where, doc, setDoc, onSnapshot } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Badge } from '../ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../ui/dialog';
import { toast } from 'sonner@2.0.3';
import { Search, Building2, BookOpen, Calendar } from 'lucide-react';

export default function BrowseCourses() {
  const { currentUser, userProfile } = useAuth();
  const [institutions, setInstitutions] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [filteredCourses, setFilteredCourses] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedInstitution, setSelectedInstitution] = useState('all');
  const [selectedCourse, setSelectedCourse] = useState<any>(null);
  const [showApplicationDialog, setShowApplicationDialog] = useState(false);
  const [applying, setApplying] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribers: (() => void)[] = [];

    // Real-time listener for active institutions
    const institutionsQuery = query(
      collection(db, 'users'),
      where('role', '==', 'institute'),
      where('status', '==', 'active')
    );
    const unsubInstitutions = onSnapshot(institutionsQuery, (snapshot) => {
      const institutionsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setInstitutions(institutionsData);
    });
    unsubscribers.push(unsubInstitutions);

    // Real-time listener for active courses
    const coursesQuery = query(
      collection(db, 'courses'),
      where('status', '==', 'active')
    );
    const unsubCourses = onSnapshot(coursesQuery, (snapshot) => {
      const coursesData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setCourses(coursesData);
      setFilteredCourses(coursesData);
      setLoading(false);
    }, (error) => {
      console.error('Error loading courses:', error);
      toast.error('Failed to load courses');
      setLoading(false);
    });
    unsubscribers.push(unsubCourses);

    return () => {
      unsubscribers.forEach(unsub => unsub());
    };
  }, []);

  useEffect(() => {
    filterCourses();
  }, [searchTerm, selectedInstitution, courses]);

  const filterCourses = () => {
    let filtered = courses;

    // Filter by institution
    if (selectedInstitution !== 'all') {
      filtered = filtered.filter(course => course.instituteId === selectedInstitution);
    }

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(course =>
        course.courseName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        course.faculty?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredCourses(filtered);
  };

  const checkApplicationEligibility = (course: any) => {
    // Check if student meets minimum requirements
    const studentGrade = parseFloat(userProfile?.gradeAverage || '0');
    const requiredGrade = parseFloat(course.minGrade || '0');

    if (studentGrade < requiredGrade) {
      return {
        eligible: false,
        reason: `Minimum grade requirement: ${requiredGrade}%. Your grade: ${studentGrade}%`
      };
    }

    return { eligible: true, reason: '' };
  };

  const handleApply = async () => {
    if (!currentUser || !selectedCourse) return;

    const eligibility = checkApplicationEligibility(selectedCourse);
    if (!eligibility.eligible) {
      toast.error(eligibility.reason);
      return;
    }

    try {
      setApplying(true);

      // Check applications count for this institution
      const applicationsQuery = query(
        collection(db, 'applications'),
        where('studentId', '==', currentUser.uid),
        where('instituteId', '==', selectedCourse.instituteId)
      );
      const applicationsSnapshot = await getDocs(applicationsQuery);

      if (applicationsSnapshot.size >= 2) {
        toast.error('You can only apply for a maximum of 2 courses per institution');
        setShowApplicationDialog(false);
        return;
      }

      // Create application
      const applicationRef = doc(collection(db, 'applications'));
      await setDoc(applicationRef, {
        studentId: currentUser.uid,
        studentName: `${userProfile.firstName} ${userProfile.lastName}`,
        studentEmail: userProfile.email,
        courseId: selectedCourse.id,
        courseName: selectedCourse.courseName,
        instituteId: selectedCourse.instituteId,
        instituteName: selectedCourse.instituteName,
        faculty: selectedCourse.faculty,
        status: 'pending',
        gradeAverage: userProfile.gradeAverage,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });

      toast.success('Application submitted successfully!');
      setShowApplicationDialog(false);
    } catch (error) {
      console.error('Error submitting application:', error);
      toast.error('Failed to submit application');
    } finally {
      setApplying(false);
    }
  };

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
        <h1>Browse Courses</h1>
        <p className="text-muted-foreground">
          Explore courses from institutions across Lesotho
        </p>
      </div>

      {/* Filters */}
      <Card className="border-border bg-card">
        <CardContent className="pt-6">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search courses or faculties..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            <Select value={selectedInstitution} onValueChange={setSelectedInstitution}>
              <SelectTrigger>
                <SelectValue placeholder="All Institutions" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Institutions</SelectItem>
                {institutions.map((inst) => (
                  <SelectItem key={inst.id} value={inst.id}>
                    {inst.instituteName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Courses Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredCourses.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <BookOpen className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No courses found</p>
          </div>
        ) : (
          filteredCourses.map((course) => {
            const eligibility = checkApplicationEligibility(course);
            return (
              <Card key={course.id} className="hover:shadow-lg transition-shadow border-border bg-card">
                <CardHeader>
                  <div className="flex items-start justify-between mb-2">
                    <Building2 className="h-5 w-5 text-muted-foreground" />
                    <Badge>{course.duration}</Badge>
                  </div>
                  <CardTitle>{course.courseName}</CardTitle>
                  <CardDescription>{course.instituteName}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <p className="text-sm text-muted-foreground">Faculty: {course.faculty}</p>
                    <p className="text-sm text-muted-foreground">
                      Min. Grade Required: {course.minGrade}%
                    </p>
                    {course.intakeDate && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mt-2">
                        <Calendar className="h-4 w-4" />
                        <span>Next Intake: {course.intakeDate}</span>
                      </div>
                    )}
                  </div>

                  <Button
                    className="w-full"
                    onClick={() => {
                      setSelectedCourse(course);
                      setShowApplicationDialog(true);
                    }}
                    disabled={!eligibility.eligible}
                  >
                    {eligibility.eligible ? 'Apply Now' : 'Not Eligible'}
                  </Button>

                  {!eligibility.eligible && (
                    <p className="text-xs text-red-600">{eligibility.reason}</p>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Application Dialog */}
      <Dialog open={showApplicationDialog} onOpenChange={setShowApplicationDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Application</DialogTitle>
            <DialogDescription>
              Are you sure you want to apply for this course?
            </DialogDescription>
          </DialogHeader>

          {selectedCourse && (
            <div className="space-y-3 py-4">
              <div>
                <p className="text-sm text-gray-600">Course</p>
                <p>{selectedCourse.courseName}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Institution</p>
                <p>{selectedCourse.instituteName}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Faculty</p>
                <p>{selectedCourse.faculty}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Duration</p>
                <p>{selectedCourse.duration}</p>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowApplicationDialog(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleApply} disabled={applying}>
              {applying ? 'Submitting...' : 'Confirm Application'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}