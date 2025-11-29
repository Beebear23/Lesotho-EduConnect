import React, { useEffect, useState } from 'react';
import { collection, query, where, getDocs, addDoc, updateDoc, deleteDoc, writeBatch, doc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { toast } from 'sonner';
import { BookOpen, PlusCircle, Trash2, Edit2, LayoutList } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../ui/dialog';
import { Label } from '../ui/label';
import { Link } from 'react-router-dom';

interface Faculty {
  id: string;
  name: string;
  instituteId: string;
}

export default function InstituteManageFaculties() {
  const { currentUser } = useAuth();
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddFacultyDialog, setShowAddFacultyDialog] = useState(false);
  const [newFacultyName, setNewFacultyName] = useState('');
  const [showEditFacultyDialog, setShowEditFacultyDialog] = useState(false);
  const [currentFaculty, setCurrentFaculty] = useState<Faculty | null>(null);

  useEffect(() => {
    if (currentUser) {
      loadFaculties(currentUser.uid);
    } else {
      setLoading(false);
    }
  }, [currentUser]);

  const loadFaculties = async (instituteId: string) => {
    try {
      const q = query(collection(db, 'faculties'), where('instituteId', '==', instituteId));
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

  const handleAddFaculty = async () => {
    if (!newFacultyName || !currentUser) {
      toast.error('Please enter a faculty name');
      return;
    }

    try {
      await addDoc(collection(db, 'faculties'), {
        name: newFacultyName,
        instituteId: currentUser.uid
      });
      toast.success('Faculty added!');
      setNewFacultyName('');
      setShowAddFacultyDialog(false);
      loadFaculties(currentUser.uid);
    } catch (error) {
      console.error('Error adding faculty:', error);
      toast.error('Failed to add faculty');
    }
  };

  const handleEditFaculty = async () => {
    if (!currentFaculty || !currentUser) {
      toast.error('Invalid faculty data');
      return;
    }

    try {
      await updateDoc(doc(db, 'faculties', currentFaculty.id), {
        name: currentFaculty.name
      });
      toast.success('Faculty updated!');
      setShowEditFacultyDialog(false);
      loadFaculties(currentUser.uid);
    } catch (error) {
      console.error('Error updating faculty:', error);
      toast.error('Failed to update faculty');
    }
  };

  const handleDeleteFaculty = async (id: string) => {
    if (!confirm('Are you sure you want to delete this faculty and all its courses?')) {
      return;
    }

    if (!currentUser) {
      toast.error('User not authenticated');
      return;
    }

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
      loadFaculties(currentUser.uid);
    } catch (error) {
      console.error('Error deleting faculty:', error);
      toast.error('Failed to delete faculty');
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
        <div>
          <h1 className="text-3xl mb-1 text-foreground">Manage Faculties</h1>
          <p className="text-muted-foreground">Add and manage your institution's faculties</p>
        </div>
        <Button
          onClick={() => setShowAddFacultyDialog(true)}
          className="bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <PlusCircle className="h-4 w-4 mr-2" />
          Add Faculty
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {faculties.length === 0 && !loading ? (
          <p className="text-muted-foreground col-span-full text-center">
            No faculties added yet. Add one to get started!
          </p>
        ) : (
          faculties.map(faculty => (
            <Card key={faculty.id} className="shadow-sm border-border bg-card text-card-foreground">
              <CardHeader className="flex-row items-center justify-between pb-2">
                <div className="flex items-center gap-3">
                  <BookOpen className="h-5 w-5 text-primary" />
                  <CardTitle className="text-lg">{faculty.name}</CardTitle>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      setCurrentFaculty(faculty);
                      setShowEditFacultyDialog(true);
                    }}
                    className="text-secondary hover:text-secondary/80"
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDeleteFaculty(faculty.id)}
                    className="text-destructive hover:text-destructive-foreground"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <Button
                  size="sm"
                  className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/80"
                  asChild
                >
                  <Link to={`/institute/faculties/${faculty.id}/courses`}>
                    <LayoutList className="h-4 w-4 mr-2" />
                    Manage Courses
                  </Link>
                </Button>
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
            <CardDescription className="text-muted-foreground">
              Enter the name of the new faculty.
            </CardDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="newFacultyName" className="text-right text-foreground">
                Faculty Name
              </Label>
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
            <Button
              variant="outline"
              onClick={() => setShowAddFacultyDialog(false)}
              className="border-border text-foreground hover:bg-accent"
            >
              Cancel
            </Button>
            <Button
              onClick={handleAddFaculty}
              disabled={!newFacultyName.trim()}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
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
            <CardDescription className="text-muted-foreground">
              Update the name of the faculty.
            </CardDescription>
          </DialogHeader>
          {currentFaculty && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="editFacultyName" className="text-right text-foreground">
                  Faculty Name
                </Label>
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
            <Button
              variant="outline"
              onClick={() => setShowEditFacultyDialog(false)}
              className="border-border text-foreground hover:bg-accent"
            >
              Cancel
            </Button>
            <Button
              onClick={handleEditFaculty}
              disabled={!currentFaculty?.name.trim()}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}