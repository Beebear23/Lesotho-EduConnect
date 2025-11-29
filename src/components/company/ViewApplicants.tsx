import { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../ui/dialog';
import { toast } from 'sonner';
import { Users, Mail, GraduationCap, FileText, CheckCircle2, XCircle } from 'lucide-react';

export default function ViewApplicants() {
  const { currentUser } = useAuth();
  const [applications, setApplications] = useState<any[]>([]);
  const [filteredApplications, setFilteredApplications] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedApplication, setSelectedApplication] = useState<any>(null);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser) return;

    // Real-time listener for job applications
    const q = query(
      collection(db, 'jobApplications'),
      where('companyId', '==', currentUser.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const apps = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));

      // Calculate qualification score for each applicant
      const scoredApps = apps.map(app => {
        const score = calculateQualificationScore(app);
        return { ...app, qualificationScore: score };
      });

      // Sort by qualification score (highest first) - but show ALL applicants
      scoredApps.sort((a, b) => b.qualificationScore - a.qualificationScore);

      setApplications(scoredApps);
      setFilteredApplications(scoredApps);
      setLoading(false);
    }, (error) => {
      console.error('Error loading applications:', error);
      toast.error('Failed to load applications');
      setLoading(false);
    });

    return () => unsubscribe();
  }, [currentUser]);

  // Calculate qualification score based on multiple factors
  const calculateQualificationScore = (applicant: any) => {
    // If admin has assigned a score, use that instead
    if (applicant.qualificationScore !== undefined && applicant.qualificationScore !== null) {
      return applicant.qualificationScore;
    }

    // Otherwise, calculate automatically
    let score = 0;

    // Academic performance (40 points max)
    score += (parseFloat(applicant.gradeAverage || '0') / 100) * 40;

    // Certificates (30 points max)
    const certificateCount = applicant.certificates?.length || 0;
    score += Math.min(certificateCount * 10, 30);

    // Work experience (20 points max)
    const hasExperience = applicant.workExperience || 0;
    score += Math.min(hasExperience * 5, 20);

    // Relevance/Readiness (10 points max)
    if (applicant.transcripts && applicant.transcripts.length > 0) {
      score += 10;
    }

    return Math.round(score);
  };

  useEffect(() => {
    if (statusFilter === 'all') {
      setFilteredApplications(applications);
    } else {
      setFilteredApplications(applications.filter(app => app.status === statusFilter));
    }
  }, [statusFilter, applications]);

  const handleStatusUpdate = async (applicationId: string, newStatus: string) => {
    try {
      await updateDoc(doc(db, 'jobApplications', applicationId), {
        status: newStatus,
        updatedAt: new Date().toISOString()
      });
      toast.success(`Application ${newStatus}`);
      setShowDetailsDialog(false);
    } catch (error) {
      console.error('Error updating application:', error);
      toast.error('Failed to update application');
    }
  };

  const viewDetails = (application: any) => {
    setSelectedApplication(application);
    setShowDetailsDialog(true);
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="mb-2">Job Applicants</h1>
          <p className="text-muted-foreground">Review and manage job applications</p>
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Applications</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="accepted">Accepted</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filteredApplications.length === 0 ? (
        <Card className="border-border bg-card">
          <CardContent className="text-center py-12">
            <Users className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="mb-2">No applications found</h3>
            <p className="text-muted-foreground">
              {statusFilter === 'all'
                ? 'You haven\'t received any applications yet'
                : `No ${statusFilter} applications`}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredApplications.map((application) => (
            <Card key={application.id} className="border-border bg-card">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle>{application.studentName}</CardTitle>
                    <CardDescription>{application.jobTitle}</CardDescription>
                  </div>
                  <Badge
                    variant={
                      application.status === 'accepted' ? 'default' :
                        application.status === 'rejected' ? 'destructive' :
                          'secondary'
                    }
                  >
                    {application.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-4 mb-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Mail className="h-4 w-4" />
                    <span>{application.studentEmail}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <GraduationCap className="h-4 w-4" />
                    <span>Grade Average: {application.gradeAverage}%</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <FileText className="h-4 w-4" />
                    <span>Transcripts: {application.transcripts?.length || 0}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <FileText className="h-4 w-4" />
                    <span>Certificates: {application.certificates?.length || 0}</span>
                  </div>
                </div>

                {/* Qualification Score Badge */}
                <div className="mb-4">
                  <Badge variant="outline" className="text-sm border-green-500 text-green-700 bg-green-50">
                    Qualification Score: {application.qualificationScore}/100
                  </Badge>
                </div>

                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => viewDetails(application)}>
                    View Details
                  </Button>
                  {application.status === 'pending' && (
                    <>
                      <Button
                        size="sm"
                        variant="default"
                        onClick={() => handleStatusUpdate(application.id, 'accepted')}
                      >
                        <CheckCircle2 className="h-4 w-4 mr-1" />
                        Accept
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleStatusUpdate(application.id, 'rejected')}
                      >
                        <XCircle className="h-4 w-4 mr-1" />
                        Reject
                      </Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Application Details</DialogTitle>
            <DialogDescription>
              Review applicant information
            </DialogDescription>
          </DialogHeader>

          {selectedApplication && (
            <div className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Applicant Name</p>
                  <p>{selectedApplication.studentName}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Email</p>
                  <p>{selectedApplication.studentEmail}</p>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Position Applied For</p>
                  <p>{selectedApplication.jobTitle}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Status</p>
                  <Badge
                    variant={
                      selectedApplication.status === 'accepted' ? 'default' :
                        selectedApplication.status === 'rejected' ? 'destructive' :
                          'secondary'
                    }
                  >
                    {selectedApplication.status}
                  </Badge>
                </div>
              </div>

              <div>
                <p className="text-sm text-muted-foreground">Grade Average</p>
                <p>{selectedApplication.gradeAverage}%</p>
              </div>

              <div>
                <p className="text-sm text-muted-foreground">Documents Submitted</p>
                <div className="mt-2 space-y-2">
                  <p className="text-sm">
                    Transcripts: {selectedApplication.transcripts?.length || 0}
                  </p>
                  <p className="text-sm">
                    Certificates: {selectedApplication.certificates?.length || 0}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-sm text-muted-foreground">Application Date</p>
                <p>
                  {selectedApplication.createdAt
                    ? new Date(selectedApplication.createdAt).toLocaleString()
                    : 'N/A'}
                </p>
              </div>

              {selectedApplication.status === 'pending' && (
                <div className="flex gap-2 pt-4 border-t">
                  <Button
                    className="flex-1"
                    onClick={() => handleStatusUpdate(selectedApplication.id, 'accepted')}
                  >
                    <CheckCircle2 className="h-4 w-4 mr-2" />
                    Accept Application
                  </Button>
                  <Button
                    variant="destructive"
                    className="flex-1"
                    onClick={() => handleStatusUpdate(selectedApplication.id, 'rejected')}
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    Reject Application
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
