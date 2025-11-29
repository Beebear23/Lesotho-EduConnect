import { useEffect, useState } from 'react';
import { collection, query, where, getDocs, doc, setDoc, onSnapshot } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../ui/dialog';
import { toast } from 'sonner'; // Corrected import
import { Briefcase, MapPin, DollarSign, Clock, AlertCircle } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

export default function JobOpportunities() {
  const { currentUser, userProfile } = useAuth();
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<any[]>([]);
  const [selectedJob, setSelectedJob] = useState<any>(null);
  const [showApplicationDialog, setShowApplicationDialog] = useState(false);
  const [applying, setApplying] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Real-time listener for active jobs
    const jobsQuery = query(
      collection(db, 'jobs'),
      where('status', '==', 'active')
    );
    
    const unsubscribe = onSnapshot(jobsQuery, (snapshot) => {
      const jobsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setJobs(jobsData);
      setLoading(false);
    }, (error) => {
      console.error('Error loading jobs:', error);
      toast.error('Failed to load jobs');
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleApplyForJob = async () => {
    if (!currentUser || !selectedJob || !userProfile) return;

    if (!userProfile.isGraduated) {
      toast.error('You must be graduated to apply for job opportunities.');
      return;
    }

    try {
      setApplying(true);

      const applicationRef = doc(collection(db, 'jobApplications'));
      await setDoc(applicationRef, {
        studentId: currentUser.uid,
        studentName: `${userProfile.firstName} ${userProfile.lastName}`,
        studentEmail: userProfile.email,
        jobId: selectedJob.id,
        jobTitle: selectedJob.title,
        companyId: selectedJob.companyId,
        companyName: selectedJob.companyName,
        status: 'pending',
        gradeAverage: userProfile.gradeAverage || 0, // Ensure gradeAverage is included
        certificates: userProfile.certificates || [],
        createdAt: new Date().toISOString()
      });

      toast.success('Application submitted successfully!');
      setShowApplicationDialog(false);
    } catch (error) {
      console.error('Error applying for job:', error);
      toast.error('Failed to submit application');
    } finally {
      setApplying(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Check if gradeAverage is set (replacing old transcripts check)
  if (!userProfile?.gradeAverage || userProfile.gradeAverage === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl mb-2 text-foreground">Job Opportunities</h1>
          <p className="text-muted-foreground">Connect with employment opportunities</p>
        </div>

        <Card className="border-border bg-card text-card-foreground">
          <CardContent className="text-center py-12">
            <AlertCircle className="h-16 w-16 text-yellow-500 mx-auto mb-4" />
            <h3 className="text-xl mb-2 text-foreground">Update Your Average Grade First</h3>
            <p className="text-muted-foreground mb-4">
              To access job opportunities, please update your academic average grade in the Documents & Grades section.
            </p>
            <Button onClick={() => navigate('/student/documents')} className="bg-primary text-primary-foreground hover:bg-primary/90">
              Update Documents & Grades
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl mb-2 text-foreground">Job Opportunities</h1>
        <p className="text-muted-foreground">Browse and apply for jobs matching your qualifications</p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {jobs.length === 0 ? (
          <div className="col-span-full">
            <Card className="border-border bg-card text-card-foreground">
              <CardContent className="text-center py-12">
                <Briefcase className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No job opportunities available at the moment</p>
              </CardContent>
            </Card>
          </div>
        ) : (
          jobs.map((job) => (
            <Card key={job.id} className="hover:shadow-lg transition-shadow border-border bg-card text-card-foreground">
              <CardHeader>
                <div className="flex items-start justify-between mb-2">
                  <Briefcase className="h-5 w-5 text-primary" />
                  <Badge variant="outline" className="border-primary text-primary">{job.type}</Badge>
                </div>
                <CardTitle className="text-foreground">{job.title}</CardTitle>
                <CardDescription className="text-muted-foreground">{job.companyName}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  {job.location && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <MapPin className="h-4 w-4 text-primary" />
                      <span>{job.location}</span>
                    </div>
                  )}
                  {job.salary && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <DollarSign className="h-4 w-4 text-primary" />
                      <span>{job.salary}</span>
                    </div>
                  )}
                  {job.deadline && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Clock className="h-4 w-4 text-primary" />
                      <span>Deadline: {new Date(job.deadline).toLocaleDateString()}</span>
                    </div>
                  )}
                </div>

                <p className="text-sm text-muted-foreground line-clamp-3">{job.description}</p>

                <Button
                  className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                  onClick={() => {
                    setSelectedJob(job);
                    setShowApplicationDialog(true);
                  }}
                >
                  Apply Now
                </Button>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <Dialog open={showApplicationDialog} onOpenChange={setShowApplicationDialog}>
        <DialogContent className="bg-card text-card-foreground">
          <DialogHeader>
            <DialogTitle>Apply for Job</DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Confirm your application for this position
            </DialogDescription>
          </DialogHeader>

          {selectedJob && userProfile && (
            <div className="space-y-3 py-4">
              <div>
                <p className="text-sm text-muted-foreground">Position</p>
                <p className="text-foreground font-medium">{selectedJob.title}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Company</p>
                <p className="text-foreground font-medium">{selectedJob.companyName}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Your Qualifications</p>
                <p className="text-sm text-foreground">
                  Grade Average: {userProfile.gradeAverage || 0}%<br />
                  Certificates: {userProfile.certificates?.length || 0}
                </p>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowApplicationDialog(false)} className="border-border text-foreground hover:bg-accent">
              Cancel
            </Button>
            <Button onClick={handleApplyForJob} disabled={applying || !userProfile?.isGraduated} className="bg-primary text-primary-foreground hover:bg-primary/90">
              {applying ? 'Submitting...' : (userProfile?.isGraduated ? 'Submit Application' : 'Not Graduated')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}