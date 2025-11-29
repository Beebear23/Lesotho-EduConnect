import { useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { toast } from 'sonner';

export default function InstituteProfile() {
  const { currentUser, userProfile, refreshUserProfile } = useAuth();
  const [formData, setFormData] = useState({
    phone: userProfile?.phone || '',
    website: userProfile?.website || '',
    address: userProfile?.address || '',
    description: userProfile?.description || '',
    established: userProfile?.established || '',
    mission: userProfile?.mission || '',
    vision: userProfile?.vision || '',
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    try {
      setSaving(true);
      await updateDoc(doc(db, 'users', currentUser.uid), formData);
      toast.success('Profile updated successfully!');
      refreshUserProfile();
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl mb-2 text-foreground">Institution Profile</h1>
        <p className="text-muted-foreground">Manage your institution information</p>
      </div>

      <Card className="border-border bg-card text-card-foreground">
        <CardHeader>
          <CardTitle className="text-xl">Institution Details</CardTitle>
          <CardDescription className="text-muted-foreground">Update your institution's information</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label className="text-foreground">Institution Name</Label>
              <Input value={userProfile?.instituteName || ''} disabled className="bg-input-background border-border text-foreground" />
            </div>

            <div className="space-y-2">
              <Label className="text-foreground">Email</Label>
              <Input value={userProfile?.email || ''} disabled className="bg-input-background border-border text-foreground" />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="phone" className="text-foreground">Phone Number</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="bg-input-background border-border text-foreground"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="website" className="text-foreground">Website</Label>
                <Input
                  id="website"
                  type="url"
                  value={formData.website}
                  onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                  className="bg-input-background border-border text-foreground"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="address" className="text-foreground">Address</Label>
              <Input
                id="address"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="bg-input-background border-border text-foreground"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="established" className="text-foreground">Established Year</Label>
              <Input
                id="established"
                type="number"
                value={formData.established}
                onChange={(e) => setFormData({ ...formData, established: e.target.value })}
                className="bg-input-background border-border text-foreground"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="mission" className="text-foreground">Mission</Label>
              <Textarea
                id="mission"
                rows={4}
                value={formData.mission}
                onChange={(e) => setFormData({ ...formData, mission: e.target.value })}
                className="bg-input-background border-border text-foreground"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="vision" className="text-foreground">Vision</Label>
              <Textarea
                id="vision"
                rows={4}
                value={formData.vision}
                onChange={(e) => setFormData({ ...formData, vision: e.target.value })}
                className="bg-input-background border-border text-foreground"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description" className="text-foreground">Description</Label>
              <Textarea
                id="description"
                rows={4}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="bg-input-background border-border text-foreground"
              />
            </div>

            <Button type="submit" disabled={saving} className="bg-primary text-primary-foreground hover:bg-primary/90">
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
