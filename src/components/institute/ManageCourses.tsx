import React, { useEffect, useState } from 'react';
import { collection, query, where, getDocs, addDoc, updateDoc, deleteDoc, doc, setDoc, onSnapshot } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { toast } from 'sonner';
import { Plus, Edit2, Trash2, ArrowLeft } from 'lucide-react';
import { useParams, Link } from 'react-router-dom';

interface Course {
  id: string;
  courseName: string;
  facultyId: string;
  facultyName?: string;
  instituteId: string;
  instituteName?: string;
  duration: string;
  minGrade: string;
  description: string;
  intakeDate: string;
  status: 'active' | 'inactive';
}

interface Faculty {
  id: string;
  name: string;
}

export default function ManageCourses() {
  const { currentUser, userProfile } = useAuth();
  const { facultyId } = useParams<{ facultyId: string }>();
  const [facultyName, setFacultyName] = useState('');
  const [courses, setCourses] = useState<Course[]>([]);
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [showDialog, setShowDialog] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [formData, setFormData] = useState<Omit<Course, 'id' | 'instituteId' | 'instituteName' | 'facultyName'> & { facultyId: string; }>({
    courseName: '',
    facultyId: facultyId || '',
    duration: '',
    minGrade: '',
    description: '',
    intakeDate: '',
    status: 'active'
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser) return;
    loadCoursesAndFaculties(currentUser.uid, facultyId);
  }, [currentUser, facultyId]);

  const loadCoursesAndFaculties = async (instituteId: string, currentFacultyId?: string) => {
    setLoading(true);
    try {
      // Load Faculties
      const facultiesQuery = query(collection(db, 'faculties'), where('instituteId', '==', instituteId));
      const facultiesSnapshot = await getDocs(facultiesQuery);
      const facultiesData = facultiesSnapshot.docs.map(doc => ({ id: doc.id, name: doc.data().name })) as Faculty[];
      setFaculties(facultiesData);

      if (currentFacultyId) {
        const selectedFaculty = facultiesData.find(f => f.id === currentFacultyId);
        if (selectedFaculty) {
          setFacultyName(selectedFaculty.name);
          setFormData(prev => ({ ...prev, facultyId: currentFacultyId }));
        }
      }

      // Load Courses with real-time listener
      let coursesQuery;
      if (currentFacultyId) {
        coursesQuery = query(
          collection(db, 'courses'), 
          where('instituteId', '==', instituteId), 
          where('facultyId', '==', currentFacultyId)
        );
      } else {
        coursesQuery = query(collection(db, 'courses'), where('instituteId', '==', instituteId));
      }
    
      const unsubscribe = onSnapshot(coursesQuery, (snapshot) => {
        const coursesData: Course[] = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Course[];
        
        // Enrich courses with faculty names
        const enrichedCourses = coursesData.map(course => {
          const faculty = facultiesData.find(f => f.id === course.facultyId);
          return { ...course, facultyName: faculty ? faculty.name : 'N/A' };
        });
        setCourses(enrichedCourses);
        setLoading(false);
      }, (error) => {
        console.error('Error loading courses:', error);
        toast.error('Failed to load courses');
        setLoading(false);
      });

      return () => unsubscribe();

    } catch (error) {
      console.error('Error loading faculties or courses:', error);
      toast.error('Failed to load data');
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !formData.facultyId) return;

    const selectedFaculty = faculties.find(f => f.id === formData.facultyId);
    if (!selectedFaculty) {
      toast.error('Please select a valid faculty.');
      return;
    }

    try {
      const courseDataToSave = {
        ...formData,
        instituteId: currentUser.uid,
        instituteName: userProfile?.instituteName || 'N/A',
        facultyName: selectedFaculty.name,
      };

      if (editingCourse) {
        await updateDoc(doc(db, 'courses', editingCourse.id), courseDataToSave);
        toast.success('Course updated successfully!');
      } else {
        const courseRef = doc(collection(db, 'courses'));
        await setDoc(courseRef, { ...courseDataToSave, createdAt: new Date().toISOString() });
        toast.success('Course added successfully!');
      }

      setShowDialog(false);
      resetForm();
    } catch (error) {
      console.error('Error saving course:', error);
      toast.error('Failed to save course');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this course?')) return;

    try {
      await deleteDoc(doc(db, 'courses', id));
      toast.success('Course deleted');
    } catch (error) {
      console.error('Error deleting course:', error);
      toast.error('Failed to delete course');
    }
  };

  const resetForm = () => {
    setFormData({
      courseName: '',
      facultyId: facultyId || '',
      duration: '',
      minGrade: '',
      description: '',
      intakeDate: '',
      status: 'active'
    });
    setEditingCourse(null);
  };

  const openDialog = (course?: Course) => {
    if (course) {
      setEditingCourse(course);
      setFormData({ 
        courseName: course.courseName,
        facultyId: course.facultyId,
        duration: course.duration,
        minGrade: course.minGrade,
        description: course.description,
        intakeDate: course.intakeDate,
        status: course.status
      });
    } else {
      resetForm();
    }
    setShowDialog(true);
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
    </div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          {facultyId && (
            <Button variant="outline" size="icon" asChild className="border-border text-foreground hover:bg-accent">
              <Link to="/institute/faculties">
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </Button>
          )}
          <div>
            <h1 className="text-3xl mb-2 text-foreground">
              Manage Courses {facultyName && `- ${facultyName}`}
            </h1>
            <p className="text-muted-foreground">
              {facultyId ? `Courses for ${facultyName}` : 'All courses in your institution'}
            </p>
          </div>
        </div>
        <Button onClick={() => openDialog()} className="bg-primary text-primary-foreground hover:bg-primary/90">
          <Plus className="h-4 w-4 mr-2" />
          Add Course
        </Button>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {courses.length === 0 && !loading ? (
          <p className="text-muted-foreground col-span-full text-center">No courses added yet. Add one to get started!</p>
        ) : (
          courses.map((course) => (
            <Card key={course.id} className="shadow-sm border-border bg-card text-card-foreground">
              <CardHeader>
                <CardTitle className="text-lg">{course.courseName}</CardTitle>
                <CardDescription className="text-muted-foreground">{course.facultyName}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="text-sm space-y-1">
                  <p><span className="text-muted-foreground">Duration:</span> <span className="text-foreground">{course.duration}</span></p>
                  <p><span className="text-muted-foreground">Min. Grade:</span> <span className="text-foreground">{course.minGrade}%</span></p>
                  <p><span className="text-muted-foreground">Intake:</span> <span className="text-foreground">{course.intakeDate || 'Not set'}</span></p>
                  {course.description && (
                    <p><span className="text-muted-foreground">Description:</span> <span className="text-foreground">{course.description}</span></p>
                  )}
                  <p>
                    <span className="text-muted-foreground">Status:</span>{' '}
                    <span className={course.status === 'active' ? 'text-green-600' : 'text-orange-600'}>
                      {course.status}
                    </span>
                  </p>
                </div>
                
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => openDialog(course)} className="border-border text-foreground hover:bg-accent">
                    <Edit2 className="h-4 w-4 mr-1" />
                    Edit
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => handleDelete(course.id)}>
                    <Trash2 className="h-4 w-4 mr-1" />
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-2xl bg-card text-card-foreground">
          <DialogHeader>
            <DialogTitle>{editingCourse ? 'Edit Course' : 'Add New Course'}</DialogTitle>
            <DialogDescription className="text-muted-foreground">Fill in the course details</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="courseName" className="text-foreground">Course Name *</Label>
                <Input
                  id="courseName"
                  value={formData.courseName}
                  onChange={(e) => setFormData({ ...formData, courseName: e.target.value })}
                  required
                  className="bg-input-background border-border text-foreground"
                  placeholder="e.g., Computer Science"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="faculty" className="text-foreground">Faculty *</Label>
                <Select 
                  value={formData.facultyId} 
                  onValueChange={(value) => setFormData({ ...formData, facultyId: value })} 
                  required 
                  disabled={!!facultyId}
                >
                  <SelectTrigger className="bg-input-background border-border text-foreground">
                    <SelectValue placeholder="Select a Faculty" />
                  </SelectTrigger>
                  <SelectContent className="bg-card text-card-foreground border-border">
                    {faculties.map(faculty => (
                      <SelectItem key={faculty.id} value={faculty.id}>
                        {faculty.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="duration" className="text-foreground">Duration *</Label>
                <Input
                  id="duration"
                  placeholder="e.g., 3 years"
                  value={formData.duration}
                  onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                  required
                  className="bg-input-background border-border text-foreground"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="minGrade" className="text-foreground">Minimum Grade (%) *</Label>
                <Input
                  id="minGrade"
                  type="number"
                  min="0"
                  max="100"
                  value={formData.minGrade}
                  onChange={(e) => setFormData({ ...formData, minGrade: e.target.value })}
                  required
                  className="bg-input-background border-border text-foreground"
                  placeholder="e.g., 70"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description" className="text-foreground">Description</Label>
              <Input
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="bg-input-background border-border text-foreground"
                placeholder="Brief description of the course"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="intakeDate" className="text-foreground">Intake Date</Label>
              <Input
                id="intakeDate"
                type="date"
                value={formData.intakeDate}
                onChange={(e) => setFormData({ ...formData, intakeDate: e.target.value })}
                className="bg-input-background border-border text-foreground"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="status" className="text-foreground">Status</Label>
              <Select 
                value={formData.status} 
                onValueChange={(value: 'active' | 'inactive') => setFormData({ ...formData, status: value })}
              >
                <SelectTrigger className="bg-input-background border-border text-foreground">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-card text-card-foreground border-border">
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowDialog(false)} className="border-border text-foreground hover:bg-accent">
                Cancel
              </Button>
              <Button type="submit" className="bg-primary text-primary-foreground hover:bg-primary/90">
                {editingCourse ? 'Update' : 'Add'} Course
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}