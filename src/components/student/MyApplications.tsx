import { useEffect, useState } from 'react';
import { collection, query, where, getDocs, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../ui/dialog';
import { toast } from 'sonner';
import { FileText, CheckCircle2, Clock, XCircle, AlertTriangle } from 'lucide-react';

export default function MyApplications() {
  const { currentUser } = useAuth();
  const [applications, setApplications] = useState<any[]>([]);
  const [admissions, setAdmissions] = useState<any[]>([]);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [selectedAdmission, setSelectedAdmission] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadApplications();
  }, [currentUser]);

  const loadApplications = async () => {
    if (!currentUser) return;

    try {
      const applicationsQuery = query(
        collection(db, 'applications'),
        where('studentId', '==', currentUser.uid)
      );
      const snapshot = await getDocs(applicationsQuery);
      const apps = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      setApplications(apps);
      setAdmissions(apps.filter(app => app.status === 'admitted'));
    } catch (error) {
      console.error('Error loading applications:', error);
      toast.error('Failed to load applications');
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptAdmission = async (admission: any) => {
    if (!currentUser) return;

    try {
      // Update selected admission to accepted
      await updateDoc(doc(db, 'applications', admission.id), {
        status: 'accepted',
        acceptedAt: new Date().toISOString()
      });

      // Process other admitted institutions
      const otherAdmissions = admissions.filter(a => a.id !== admission.id);
      for (const other of otherAdmissions) {
        // Mark as declined
        await updateDoc(doc(db, 'applications', other.id), {
          status: 'declined',
          declinedAt: new Date().toISOString()
        });

        // Auto-promote waitlisted student for this course
        try {
          const waitlistQuery = query(
            collection(db, 'applications'),
            where('courseId', '==', other.courseId),
            where('instituteId', '==', other.instituteId),
            where('status', '==', 'waitlist')
          );
          const waitlistSnapshot = await getDocs(waitlistQuery);

          if (!waitlistSnapshot.empty) {
            // Sort by application date (oldest first)
            const waitlistedApps = waitlistSnapshot.docs
              .map(doc => ({ id: doc.id, ...doc.data() }))
              .sort((a: any, b: any) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

            // Promote the first waitlisted student
            const firstWaitlisted = waitlistedApps[0];
            await updateDoc(doc(db, 'applications', firstWaitlisted.id), {
              status: 'admitted',
              promotedAt: new Date().toISOString(),
              promotedFrom: 'waitlist'
            });

            console.log(`Auto-promoted student from waitlist for course: ${other.courseName}`);
          }
        } catch (waitlistError) {
          console.error('Error processing waitlist:', waitlistError);
          // Don't fail the whole operation if waitlist promotion fails
        }
      }

      toast.success('Admission accepted successfully!');
      setShowConfirmDialog(false);
      loadApplications();
    } catch (error) {
      console.error('Error accepting admission:', error);
      toast.error('Failed to accept admission');
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'admitted':
      case 'accepted':
        return <CheckCircle2 className="h-5 w-5 text-green-600" />;
      case 'pending':
        return <Clock className="h-5 w-5 text-yellow-600" />;
      case 'rejected':
      case 'declined':
        return <XCircle className="h-5 w-5 text-red-600" />;
      case 'waitlist':
        return <AlertTriangle className="h-5 w-5 text-orange-600" />;
      default:
        return <FileText className="h-5 w-5 text-gray-600" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const config: any = {
      admitted: { variant: 'default', label: 'Admitted' },
      accepted: { variant: 'default', label: 'Accepted' },
      pending: { variant: 'secondary', label: 'Pending' },
      rejected: { variant: 'destructive', label: 'Rejected' },
      declined: { variant: 'outline', label: 'Declined' },
      waitlist: { variant: 'outline', label: 'Waitlist' }
    };
    const { variant, label } = config[status] || { variant: 'secondary', label: status };
    return <Badge variant={variant}>{label}</Badge>;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl mb-2">My Applications</h1>
        <p className="text-gray-600">Track your course applications and admissions</p>
      </div>

      {/* Multiple Admissions Alert */}
      {admissions.length > 1 && (
        <Card className="border-orange-200 bg-orange-50">
          <CardHeader>
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-6 w-6 text-orange-600 mt-1" />
              <div>
                <CardTitle className="text-orange-900">Action Required</CardTitle>
                <CardDescription className="text-orange-700">
                  You have been admitted to multiple institutions. Please select one to accept.
                  Others will be automatically declined.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
        </Card>
      )}

      {/* Applications List */}
      {applications.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <FileText className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600 mb-4">You haven't submitted any applications yet</p>
            <Button>Browse Courses</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => (
            <Card key={app.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    {getStatusIcon(app.status)}
                    <div>
                      <CardTitle className="text-lg">{app.courseName}</CardTitle>
                      <CardDescription>{app.instituteName}</CardDescription>
                    </div>
                  </div>
                  {getStatusBadge(app.status)}
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <p className="text-sm text-gray-600">Faculty</p>
                    <p>{app.faculty}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Applied On</p>
                    <p>{new Date(app.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>

                {app.status === 'admitted' && admissions.length > 1 && (
                  <Button
                    className="w-full"
                    onClick={() => {
                      setSelectedAdmission(app);
                      setShowConfirmDialog(true);
                    }}
                  >
                    Accept This Admission
                  </Button>
                )}

                {app.status === 'accepted' && (
                  <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                    <p className="text-green-800">
                      You have accepted this admission. Welcome to {app.instituteName}!
                    </p>
                  </div>
                )}

                {app.status === 'waitlist' && (
                  <div className="p-4 bg-orange-50 border border-orange-200 rounded-lg">
                    <p className="text-orange-800">
                      You are on the waitlist. You will be notified if a spot becomes available.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Confirm Accept Dialog */}
      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Admission Acceptance</DialogTitle>
            <DialogDescription>
              Are you sure you want to accept this admission? This action will decline all other admissions.
            </DialogDescription>
          </DialogHeader>

          {selectedAdmission && (
            <div className="space-y-3 py-4">
              <div>
                <p className="text-sm text-gray-600">Course</p>
                <p>{selectedAdmission.courseName}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Institution</p>
                <p>{selectedAdmission.instituteName}</p>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConfirmDialog(false)}>
              Cancel
            </Button>
            <Button onClick={() => handleAcceptAdmission(selectedAdmission)}>
              Accept Admission
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
