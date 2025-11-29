import { useState, useEffect } from 'react';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { doc, updateDoc } from 'firebase/firestore';
import { storage, db } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { toast } from 'sonner'; // Corrected import
import { Upload, FileText, CheckCircle2, X, Save } from 'lucide-react';

export default function UploadDocuments() {
  const { currentUser, userProfile, refreshUserProfile } = useAuth();
  const [uploading, setUploading] = useState(false);
  const [averageGrade, setAverageGrade] = useState<string>(userProfile?.gradeAverage?.toString() || '');
  const [savingGrade, setSavingGrade] = useState(false);

  useEffect(() => {
    if (userProfile?.gradeAverage) {
      setAverageGrade(userProfile.gradeAverage.toString());
    }
  }, [userProfile?.gradeAverage]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'certificate') => {
    const file = e.target.files?.[0];
    if (!file || !currentUser) return;

    try {
      setUploading(true);

      // Upload file to Firebase Storage
      const storageRef = ref(storage, `users/${currentUser.uid}/certificates/${file.name}`);
      await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(storageRef);

      // Update user profile in Firestore
      const userRef = doc(db, 'users', currentUser.uid);
      const existingDocs = userProfile?.certificates || [];

      await updateDoc(userRef, {
        certificates: [
          ...existingDocs,
          {
            name: file.name,
            url: downloadURL,
            uploadedAt: new Date().toISOString()
          }
        ]
      });

      toast.success(`Certificate uploaded successfully!`);
      refreshUserProfile();
      
      // Reset input
      e.target.value = '';
    } catch (error) {
      console.error('Error uploading file:', error);
      toast.error('Failed to upload file');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteDocument = async (type: 'certificate', index: number) => {
    if (!currentUser) return;

    try {
      const userRef = doc(db, 'users', currentUser.uid);
      const docs = [...(userProfile?.certificates || [])];
      docs.splice(index, 1);

      await updateDoc(userRef, {
        certificates: docs
      });

      toast.success('Document deleted');
      refreshUserProfile();
    } catch (error) {
      console.error('Error deleting document:', error);
      toast.error('Failed to delete document');
    }
  };

  const handleSaveAverageGrade = async () => {
    if (!currentUser) return;
    const grade = parseFloat(averageGrade);

    if (isNaN(grade) || grade < 0 || grade > 100) {
      toast.error('Please enter a valid percentage between 0 and 100.');
      return;
    }

    try {
      setSavingGrade(true);
      const userRef = doc(db, 'users', currentUser.uid);
      await updateDoc(userRef, { gradeAverage: grade });
      toast.success('Average grade updated successfully!');
      refreshUserProfile();
    } catch (error) {
      console.error('Error saving average grade:', error);
      toast.error('Failed to save average grade');
    } finally {
      setSavingGrade(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl mb-2">Manage Documents & Grades</h1>
        <p className="text-gray-600">
          Update your academic average grade and upload additional certificates
        </p>
      </div>

      {/* Average Grade Input */}
      <Card>
        <CardHeader>
          <CardTitle>Academic Average Grade</CardTitle>
          <CardDescription>
            Enter your overall academic average grade as a percentage.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="averageGrade">Average Grade (%)</Label>
            <div className="flex items-center gap-4">
              <Input
                id="averageGrade"
                type="number"
                min="0"
                max="100"
                value={averageGrade}
                onChange={(e) => setAverageGrade(e.target.value)}
                className="w-32"
              />
              <Button onClick={handleSaveAverageGrade} disabled={savingGrade}>
                <Save className="h-4 w-4 mr-2" />
                {savingGrade ? 'Saving...' : 'Save Grade'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Upload Certificates */}
      <Card>
        <CardHeader>
          <CardTitle>Additional Certificates</CardTitle>
          <CardDescription>
            Upload any additional certificates, awards, or qualifications
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="certificate">Upload New Certificate</Label>
            <div className="flex items-center gap-4">
              <input
                id="certificate"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => handleFileUpload(e, 'certificate')}
                disabled={uploading}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => document.getElementById('certificate')?.click()}
                disabled={uploading}
              >
                <Upload className="h-4 w-4 mr-2" />
                {uploading ? 'Uploading...' : 'Select File'}
              </Button>
              <p className="text-sm text-gray-500">
                Accepted formats: PDF, JPG, PNG (Max 10MB)
              </p>
            </div>
          </div>

          {/* Uploaded Certificates */}
          {userProfile?.certificates && userProfile.certificates.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium">Uploaded Certificates:</p>
              {userProfile.certificates.map((doc: any, index: number) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                    <div>
                      <p className="text-sm">{doc.name}</p>
                      <p className="text-xs text-gray-500">
                        Uploaded on {new Date(doc.uploadedAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => window.open(doc.url, '_blank')}
                    >
                      <FileText className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDeleteDocument('certificate', index)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
