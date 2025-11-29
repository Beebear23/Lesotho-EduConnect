import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { collection, query, where, getDocs, addDoc, updateDoc, deleteDoc, doc, getDoc, writeBatch, onSnapshot } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { toast } from 'sonner';
import { BookOpen, PlusCircle, Save, Trash2, ArrowLeft, Edit2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../ui/dialog';
import { Label } from '../ui/label';

interface Faculty {
  id: string;
  name: string;
  instituteId: string;
}

interface Course {
  id: string;
  courseName: string;
  facultyId: string;
  facultyName: string;
  instituteId: string;
  instituteName: string;
  description: string;
  duration: string;
  minGrade: string;
  intakeDate: string;
  status: 'active' | 'inactive';
}

export default function ManageFaculties() {
  const { institutionId: instituteId } = useParams<{ institutionId: string }>();
  const [institutionName, setInstitutionName] = useState('');
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddFacultyDialog, setShowAddFacultyDialog] = useState(false);
  const [newFacultyName, setNewFacultyName] = useState('');
  const [showAddCourseDialog, setShowAddCourseDialog] = useState(false);
  const [newCourseData, setNewCourseData] = useState({
    courseName: '',
    facultyId: '',
    description: '',
    duration: '',
    minGrade: '',
    intakeDate: '',
    status: 'active' as 'active' | 'inactive',
  });
  const [selectedFacultyId, setSelectedFacultyId] = useState<string | null>(null);
  const [showEditFacultyDialog, setShowEditFacultyDialog] = useState(false);
  const [currentFaculty, setCurrentFaculty] = useState<Faculty | null>(null);
  const [showEditCourseDialog, setShowEditCourseDialog] = useState(false);
  const [currentCourse, setCurrentCourse] = useState<Course | null>(null);

  useEffect(() => {
    if (instituteId) {
      loadInstitutionData(instituteId);
      loadFaculties(instituteId);
      loadCoursesRealtime(instituteId);
    } else {
      setLoading(false);
    }
  }, [instituteId]);

  const loadInstitutionData = async (id: string) => {
    try {
      const docRef = doc(db, 'users', id);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setInstitutionName(docSnap.data().instituteName);
      } else {
        toast.error('Institution data not found');
      }
    } catch (error) {
      console.error('Error loading institution data:', error);
      toast.error('Failed to load institution data');
    }
  };

  const loadFaculties = async (id: string) => {
    try {
      const q = query(collection(db, 'faculties'), where('instituteId', '==', id));
      const snapshot = await getDocs(q);
      const facultiesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Faculty[];
      setFaculties(facultiesData);
    } catch (error) {
      console.error('Error loading faculties:', error);
      toast.error('Failed to load faculties');
    } finally {
      setLoading(false);
    }
  };

  const loadCoursesRealtime = (id: string) => {
    try {
      const q = query(collection(db, 'courses'), where('instituteId', '==', id));
      
      // Real-time listener
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const coursesData = snapshot.docs.map(doc => ({ 
          id: doc.id, 
          ...doc.data() 
        })) as Course[];
        setCourses(coursesData);
      }, (error) => {
        console.error('Error loading courses:', error);
        toast.error('Failed to load courses');
      });

      return unsubscribe;
    } catch (error) {
      console.error('Error setting up courses listener:', error);
      toast.error('Failed to load courses');
    }
  };

  const handleAddFaculty = async () => {
    if (!newFacultyName.trim() || !instituteId) {
      toast.error('Please enter a faculty name');
      return;
    }
    
    try {
      await addDoc(collection(db, 'faculties'), { 
        name: newFacultyName, 
        instituteId 
      });
      toast.success('Faculty added!');
      setNewFacultyName('');
      setShowAddFacultyDialog(false);
      loadFaculties(instituteId);
    } catch (error) {
      console.error('Error adding faculty:', error);
      toast.error('Failed to add faculty');
    }
  };

  const handleEditFaculty = async () => {
    if (!currentFaculty) return;
    
    try {
      await updateDoc(doc(db, 'faculties', currentFaculty.id), { 
        name: currentFaculty.name 
      });
      toast.success('Faculty updated!');
      setShowEditFacultyDialog(false);
      loadFaculties(currentFaculty.instituteId);
    } catch (error) {
      console.error('Error updating faculty:', error);
      toast.error('Failed to update faculty');
    }
  };

  const handleDeleteFaculty = async (id: string) => {
    if (!confirm('Are you sure you want to delete this faculty and all its courses?')) return;
    
    try {
      const batch = writeBatch(db);
      
      // Delete faculty
      batch.delete(doc(db, 'faculties', id));

      // Delete all courses under this faculty
      const coursesToDeleteQuery = query(collection(db, 'courses'), where('facultyId', '==', id));
      const coursesSnapshot = await getDocs(coursesToDeleteQuery);
      
      coursesSnapshot.docs.forEach(courseDoc => {
        batch.delete(courseDoc.ref);
      });
      
      await batch.commit();
      toast.success('Faculty and its courses deleted!');
      
      if (instituteId) {
        loadFaculties(instituteId);
      }
    } catch (error) {
      console.error('Error deleting faculty:', error);
      toast.error('Failed to delete faculty');
    }
  };

  const handleAddCourse = async () => {
    if (!newCourseData.courseName || !newCourseData.facultyId || !instituteId) {
      toast.error('Please fill in all required course details.');
      return;
    }
    
    try {
      // Get faculty name
      const selectedFaculty = faculties.find(f => f.id === newCourseData.facultyId);
      if (!selectedFaculty) {
        toast.error('Selected faculty not found');
        return;
      }

      const courseDataToSave = {
        courseName: newCourseData.courseName,
        facultyId: newCourseData.facultyId,
        facultyName: selectedFaculty.name,
        instituteId: instituteId,
        instituteName: institutionName,
        description: newCourseData.description,
        duration: newCourseData.duration,
        minGrade: newCourseData.minGrade,
        intakeDate: newCourseData.intakeDate,
        status: newCourseData.status,
        createdAt: new Date().toISOString()
      };

      await addDoc(collection(db, 'courses'), courseDataToSave);
      toast.success('Course added!');
      
      // Reset form
      setNewCourseData({ 
        courseName: '', 
        facultyId: '', 
        description: '', 
        duration: '', 
        minGrade: '', 
        intakeDate: '', 
        status: 'active' 
      });
      setShowAddCourseDialog(false);
    } catch (error) {
      console.error('Error adding course:', error);
      toast.error('Failed to add course');
    }
  };

  const handleEditCourse = async () => {
    if (!currentCourse) return;
    
    try {
      // Get faculty name
      const selectedFaculty = faculties.find(f => f.id === currentCourse.facultyId);
      
      const updateData = {
        courseName: currentCourse.courseName,
        facultyId: currentCourse.facultyId,
        facultyName: selectedFaculty?.name || currentCourse.facultyName,
        description: currentCourse.description,
        duration: currentCourse.duration,
        minGrade: currentCourse.minGrade,
        intakeDate: currentCourse.intakeDate,
        status: currentCourse.status
      };

      await updateDoc(doc(db, 'courses', currentCourse.id), updateData);
      toast.success('Course updated!');
      setShowEditCourseDialog(false);
    } catch (error) {
      console.error('Error updating course:', error);
      toast.error('Failed to update course');
    }
  };

  const handleDeleteCourse = async (id: string) => {
    if (!confirm('Are you sure you want to delete this course?')) return;
    
    try {
      await deleteDoc(doc(db, 'courses', id));
      toast.success('Course deleted!');
    } catch (error) {
      console.error('Error deleting course:', error);
      toast.error('Failed to delete course');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" asChild className="border-border text-foreground hover:bg-accent">
            <Link to="/admin/institutions">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl mb-1 text-foreground">{institutionName}</h1>
            <p className="text-muted-foreground">Manage faculties and courses for this institution</p>
          </div>
        </div>
        <Button onClick={() => setShowAddFacultyDialog(true)} className="bg-primary text-primary-foreground hover:bg-primary/90">
          <PlusCircle className="h-4 w-4 mr-2" />
          Add Faculty
        </Button>
      </div>

      <h2 className="text-2xl font-semibold mt-8 text-foreground">Faculties</h2>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {faculties.length === 0 ? (
          <p className="text-muted-foreground col-span-full text-center">No faculties added yet. Add one to get started!</p>
        ) : (
          faculties.map(faculty => (
            <Card key={faculty.id} className="shadow-sm border-border bg-card text-card-foreground">
              <CardHeader className="flex-row items-center justify-between pb-2">
                <div className="flex items-center gap-3">
                  <BookOpen className="h-5 w-5 text-primary" />
                  <CardTitle className="text-lg">{faculty.name}</CardTitle>
                </div>
                <div className="flex gap-2">
                  <Button variant="ghost" size="icon" onClick={() => {
                    setCurrentFaculty(faculty);
                    setShowEditFacultyDialog(true);
                  }} className="text-secondary hover:text-secondary/80">
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => handleDeleteFaculty(faculty.id)} className="text-destructive hover:text-destructive-foreground">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <Button size="sm" className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/80" onClick={() => {
                  setSelectedFacultyId(faculty.id);
                  setNewCourseData(prev => ({ ...prev, facultyId: faculty.id }));
                  setShowAddCourseDialog(true);
                }}>
                  <PlusCircle className="h-4 w-4 mr-2" />
                  Add Course
                </Button>
                <div className="mt-4 space-y-3">
                  {courses.filter(course => course.facultyId === faculty.id).length === 0 ? (
                    <p className="text-muted-foreground text-sm text-center">No courses in this faculty.</p>
                  ) : (
                    courses.filter(course => course.facultyId === faculty.id).map(course => (
                      <div key={course.id} className="bg-muted p-3 rounded-md border border-border space-y-2">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <p className="font-medium text-foreground">{course.courseName}</p>
                            <p className="text-sm text-muted-foreground">{course.duration}</p>
                          </div>
                          <div className="flex gap-2">
                            <Button variant="ghost" size="icon" onClick={() => {
                              setCurrentCourse(course);
                              setShowEditCourseDialog(true);
                            }} className="text-secondary hover:text-secondary/80">
                              <Edit2 className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => handleDeleteCourse(course.id)} className="text-destructive hover:text-destructive-foreground">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                        <div className="text-xs text-muted-foreground space-y-1">
                          <p><span className="font-medium">Min Grade:</span> {course.minGrade}%</p>
                          <p><span className="font-medium">Intake:</span> {course.intakeDate || 'Not set'}</p>
                          <p><span className="font-medium">Status:</span> <span className={course.status === 'active' ? 'text-green-600' : 'text-orange-600'}>{course.status}</span></p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Add Faculty Dialog */}
      <Dialog open={showAddFacultyDialog} onOpenChange={setShowAddFacultyDialog}>
        <DialogContent className="sm:max-w-[425px] bg-card text-card-foreground">
          <DialogHeader>
            <DialogTitle>Add New Faculty</DialogTitle>
            <CardDescription className="text-muted-foreground">Enter the name of the new faculty.</CardDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="newFacultyName" className="text-right text-foreground">Faculty Name</Label>
              <Input 
                id="newFacultyName" 
                value={newFacultyName} 
                onChange={(e) => setNewFacultyName(e.target.value)} 
                className="col-span-3 bg-input-background border-border text-foreground" 
                placeholder="e.g., Engineering"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddFacultyDialog(false)} className="border-border text-foreground hover:bg-accent">Cancel</Button>
            <Button onClick={handleAddFaculty} disabled={!newFacultyName.trim()} className="bg-primary text-primary-foreground hover:bg-primary/90">
              <PlusCircle className="h-4 w-4 mr-2" />
              Add Faculty
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Faculty Dialog */}
      <Dialog open={showEditFacultyDialog} onOpenChange={setShowEditFacultyDialog}>
        <DialogContent className="sm:max-w-[425px] bg-card text-card-foreground">
          <DialogHeader>
            <DialogTitle>Edit Faculty</DialogTitle>
            <CardDescription className="text-muted-foreground">Update the name of the faculty.</CardDescription>
          </DialogHeader>
          {currentFaculty && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="editFacultyName" className="text-right text-foreground">Faculty Name</Label>
                <Input 
                  id="editFacultyName" 
                  value={currentFaculty.name} 
                  onChange={(e) => setCurrentFaculty({ ...currentFaculty, name: e.target.value })} 
                  className="col-span-3 bg-input-background border-border text-foreground" 
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditFacultyDialog(false)} className="border-border text-foreground hover:bg-accent">Cancel</Button>
            <Button onClick={handleEditFaculty} disabled={!currentFaculty?.name.trim()} className="bg-primary text-primary-foreground hover:bg-primary/90">
              <Save className="h-4 w-4 mr-2" />
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Course Dialog */}
      <Dialog open={showAddCourseDialog} onOpenChange={setShowAddCourseDialog}>
        <DialogContent className="sm:max-w-[500px] bg-card text-card-foreground max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Course</DialogTitle>
            <CardDescription className="text-muted-foreground">Enter details for the new course.</CardDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="courseName" className="text-right text-foreground">Course Name *</Label>
              <Input 
                id="courseName" 
                value={newCourseData.courseName} 
                onChange={(e) => setNewCourseData({ ...newCourseData, courseName: e.target.value })} 
                className="col-span-3 bg-input-background border-border text-foreground" 
                placeholder="e.g., Computer Science"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="courseDescription" className="text-right text-foreground">Description</Label>
              <Input 
                id="courseDescription" 
                value={newCourseData.description} 
                onChange={(e) => setNewCourseData({ ...newCourseData, description: e.target.value })} 
                className="col-span-3 bg-input-background border-border text-foreground" 
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="courseDuration" className="text-right text-foreground">Duration *</Label>
              <Input 
                id="courseDuration" 
                value={newCourseData.duration} 
                onChange={(e) => setNewCourseData({ ...newCourseData, duration: e.target.value })} 
                className="col-span-3 bg-input-background border-border text-foreground" 
                placeholder="e.g., 3 years"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="minGrade" className="text-right text-foreground">Min Grade (%) *</Label>
              <Input 
                id="minGrade" 
                type="number"
                min="0"
                max="100"
                value={newCourseData.minGrade} 
                onChange={(e) => setNewCourseData({ ...newCourseData, minGrade: e.target.value })} 
                className="col-span-3 bg-input-background border-border text-foreground" 
                placeholder="e.g., 70"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="intakeDate" className="text-right text-foreground">Intake Date</Label>
              <Input 
                id="intakeDate" 
                type="date"
                value={newCourseData.intakeDate} 
                onChange={(e) => setNewCourseData({ ...newCourseData, intakeDate: e.target.value })} 
                className="col-span-3 bg-input-background border-border text-foreground" 
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="status" className="text-right text-foreground">Status</Label>
              <Select 
                value={newCourseData.status} 
                onValueChange={(value: 'active' | 'inactive') => setNewCourseData({ ...newCourseData, status: value })}
              >
                <SelectTrigger className="col-span-3 bg-input-background border-border text-foreground">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-card text-card-foreground border-border">
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddCourseDialog(false)} className="border-border text-foreground hover:bg-accent">Cancel</Button>
            <Button 
              onClick={handleAddCourse} 
              disabled={!newCourseData.courseName || !newCourseData.facultyId || !newCourseData.duration || !newCourseData.minGrade} 
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              <PlusCircle className="h-4 w-4 mr-2" />
              Add Course
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Course Dialog */}
      <Dialog open={showEditCourseDialog} onOpenChange={setShowEditCourseDialog}>
        <DialogContent className="sm:max-w-[500px] bg-card text-card-foreground max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Course</DialogTitle>
            <CardDescription className="text-muted-foreground">Update details for the course.</CardDescription>
          </DialogHeader>
          {currentCourse && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="editCourseName" className="text-right text-foreground">Course Name *</Label>
                <Input 
                  id="editCourseName" 
                  value={currentCourse.courseName} 
                  onChange={(e) => setCurrentCourse({ ...currentCourse, courseName: e.target.value })} 
                  className="col-span-3 bg-input-background border-border text-foreground" 
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="editCourseDescription" className="text-right text-foreground">Description</Label>
                <Input 
                  id="editCourseDescription" 
                  value={currentCourse.description} 
                  onChange={(e) => setCurrentCourse({ ...currentCourse, description: e.target.value })} 
                  className="col-span-3 bg-input-background border-border text-foreground" 
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="editCourseDuration" className="text-right text-foreground">Duration *</Label>
                <Input 
                  id="editCourseDuration" 
                  value={currentCourse.duration} 
                  onChange={(e) => setCurrentCourse({ ...currentCourse, duration: e.target.value })} 
                  className="col-span-3 bg-input-background border-border text-foreground" 
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="editMinGrade" className="text-right text-foreground">Min Grade (%) *</Label>
                <Input 
                  id="editMinGrade" 
                  type="number"
                  min="0"
                  max="100"
                  value={currentCourse.minGrade} 
                  onChange={(e) => setCurrentCourse({ ...currentCourse, minGrade: e.target.value })} 
                  className="col-span-3 bg-input-background border-border text-foreground" 
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="editIntakeDate" className="text-right text-foreground">Intake Date</Label>
                <Input 
                  id="editIntakeDate" 
                  type="date"
                  value={currentCourse.intakeDate} 
                  onChange={(e) => setCurrentCourse({ ...currentCourse, intakeDate: e.target.value })} 
                  className="col-span-3 bg-input-background border-border text-foreground" 
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="editStatus" className="text-right text-foreground">Status</Label>
                <Select 
                  value={currentCourse.status} 
                  onValueChange={(value: 'active' | 'inactive') => setCurrentCourse({ ...currentCourse, status: value })}
                >
                  <SelectTrigger className="col-span-3 bg-input-background border-border text-foreground">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-card text-card-foreground border-border">
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditCourseDialog(false)} className="border-border text-foreground hover:bg-accent">Cancel</Button>
            <Button 
              onClick={handleEditCourse} 
              disabled={!currentCourse?.courseName || !currentCourse?.duration || !currentCourse?.minGrade} 
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              <Save className="h-4 w-4 mr-2" />
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}