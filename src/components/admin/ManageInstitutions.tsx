import { useEffect, useState } from 'react';
import { collection, getDocs, doc, updateDoc, deleteDoc, query, where, addDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Input } from '../ui/input';
import { toast } from 'sonner';
import { Building2, Search, CheckCircle2, XCircle, Trash2, PlusCircle, Save, X, Settings } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../ui/dialog';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Link } from 'react-router-dom';

interface Institution {
  id: string;
  instituteName: string;
  email: string;
  registrationNumber: string;
  phone: string;
  address: string;
  established: string;
  mission: string;
  vision: string;
  status: 'pending' | 'active' | 'suspended';
}

export default function ManageInstitutions() {
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [currentInstitution, setCurrentInstitution] = useState<Institution | null>(null);
  const [newInstitutionData, setNewInstitutionData] = useState({
    instituteName: '',
    email: '',
    registrationNumber: '',
    phone: '',
    address: '',
    established: '',
    mission: '',
    vision: '',
  });

  useEffect(() => {
    loadInstitutions();
  }, []);

  const loadInstitutions = async () => {
    try {
      const q = query(collection(db, 'users'), where('role', '==', 'institute'));
      const snapshot = await getDocs(q);
      setInstitutions(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Institution[]);
    } catch (error) {
      console.error('Error loading institutions:', error);
      toast.error('Failed to load institutions');
    } finally {
      setLoading(false);
    }
  };

  const handleAddInstitution = async () => {
    try {
      if (!newInstitutionData.instituteName || !newInstitutionData.email || !newInstitutionData.registrationNumber) {
        toast.error('Please fill in all required fields.');
        return;
      }
      await addDoc(collection(db, 'users'), { ...newInstitutionData, role: 'institute', status: 'pending', createdAt: new Date().toISOString() });
      toast.success('Institution added successfully! Awaiting email verification.');
      setNewInstitutionData({
        instituteName: '',
        email: '',
        registrationNumber: '',
        phone: '',
        address: '',
        established: '',
        mission: '',
        vision: '',
      });
      setShowAddDialog(false);
      loadInstitutions();
    } catch (error) {
      console.error('Error adding institution:', error);
      toast.error('Failed to add institution');
    }
  };

  const handleEditInstitution = async () => {
    if (!currentInstitution) return;
    try {
      await updateDoc(doc(db, 'users', currentInstitution.id), currentInstitution);
      toast.success('Institution updated successfully!');
      setShowEditDialog(false);
      loadInstitutions();
    } catch (error) {
      console.error('Error updating institution:', error);
      toast.error('Failed to update institution');
    }
  };

  const handleApprove = async (id: string) => {
    try {
      await updateDoc(doc(db, 'users', id), { status: 'active' });
      toast.success('Institution approved');
      loadInstitutions();
    } catch (error) {
      toast.error('Failed to approve institution');
    }
  };

  const handleSuspend = async (id: string) => {
    try {
      await updateDoc(doc(db, 'users', id), { status: 'suspended' });
      toast.success('Institution suspended');
      loadInstitutions();
    } catch (error) {
      toast.error('Failed to suspend institution');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure? This action cannot be undone.')) return;

    try {
      await deleteDoc(doc(db, 'users', id));
      toast.success('Institution deleted');
      loadInstitutions();
    } catch (error) {
      toast.error('Failed to delete institution');
    }
  };

  const filteredInstitutions = institutions.filter(inst =>
    inst.instituteName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    inst.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600"></div>
    </div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl mb-2">Manage Institutions</h1>
          <p className="text-gray-600">Approve, manage, and monitor institutions</p>
        </div>
        <Button onClick={() => setShowAddDialog(true)} className="bg-primary text-primary-foreground hover:bg-primary/90">
          <PlusCircle className="h-4 w-4 mr-2" />
          Add New Institution
        </Button>
      </div>

      <Card className="border-border bg-card text-card-foreground">
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search institutions..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-input-background border-border text-foreground"
            />
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4">
        {filteredInstitutions.length === 0 && !loading ? (
          <p className="text-center text-muted-foreground">No institutions found.</p>
        ) : (
          filteredInstitutions.map((inst) => (
            <Card key={inst.id} className="shadow-sm border-border bg-card text-card-foreground">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <Building2 className="h-6 w-6 text-primary mt-1" />
                    <div>
                      <CardTitle className="text-lg">{inst.instituteName}</CardTitle>
                      <CardDescription className="text-muted-foreground">{inst.email}</CardDescription>
                    </div>
                  </div>
                  <Badge variant={inst.status === 'active' ? 'default' : inst.status === 'pending' ? 'secondary' : 'destructive'}>
                    {inst.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Reg. Number</p>
                    <p className="font-medium">{inst.registrationNumber}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Phone</p>
                    <p className="font-medium">{inst.phone}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Established</p>
                    <p className="font-medium">{inst.established}</p>
                  </div>
                  <div className="col-span-full">
                    <p className="text-muted-foreground">Address</p>
                    <p className="font-medium">{inst.address}</p>
                  </div>
                  <div className="col-span-full">
                    <p className="text-muted-foreground">Mission</p>
                    <p className="font-medium line-clamp-2">{inst.mission}</p>
                  </div>
                  <div className="col-span-full">
                    <p className="text-muted-foreground">Vision</p>
                    <p className="font-medium line-clamp-2">{inst.vision}</p>
                  </div>
                </div>

                <div className="flex gap-2 justify-end mt-4">
                  {inst.status === 'pending' && (
                    <Button size="sm" onClick={() => handleApprove(inst.id)} className="bg-green-500 hover:bg-green-600">
                      <CheckCircle2 className="h-4 w-4 mr-2" />
                      Approve
                    </Button>
                  )}
                  {inst.status === 'active' && (
                    <Button size="sm" variant="outline" onClick={() => handleSuspend(inst.id)} className="border-orange-500 text-orange-500 hover:bg-orange-50">
                      <XCircle className="h-4 w-4 mr-2" />
                      Suspend
                    </Button>
                  )}
                  <Button size="sm" variant="secondary" onClick={() => {
                    setCurrentInstitution(inst);
                    setShowEditDialog(true);
                  }} className="bg-secondary text-secondary-foreground hover:bg-secondary/80">
                    <Save className="h-4 w-4 mr-2" />
                    Edit
                  </Button>
                  <Button size="sm" variant="ghost" asChild>
                    <Link to={`/admin/institutions/${inst.id}/faculties`} className="text-primary hover:text-primary/80">
                      <Settings className="h-4 w-4 mr-2" />
                      Manage Faculties
                    </Link>
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => handleDelete(inst.id)}>
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Add Institution Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="sm:max-w-[450px] max-h-[80vh] overflow-y-auto bg-card text-card-foreground">
          <DialogHeader>
            <DialogTitle>Add New Institution</DialogTitle>
            <CardDescription className="text-muted-foreground">Enter details for the new higher learning institution.</CardDescription>
          </DialogHeader>
          <div className="grid gap-3 py-4">
            <div className="space-y-2">
              <Label htmlFor="instituteName" className="text-foreground">Institution Name</Label>
              <Input id="instituteName" value={newInstitutionData.instituteName} onChange={(e) => setNewInstitutionData({ ...newInstitutionData, instituteName: e.target.value })} className="bg-input-background border-border text-foreground" placeholder="e.g., National University of Lesotho" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email" className="text-foreground">Email</Label>
              <Input id="email" type="email" value={newInstitutionData.email} onChange={(e) => setNewInstitutionData({ ...newInstitutionData, email: e.target.value })} className="bg-input-background border-border text-foreground" placeholder="institution@example.com" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="registrationNumber" className="text-foreground">Registration Number</Label>
              <Input id="registrationNumber" value={newInstitutionData.registrationNumber} onChange={(e) => setNewInstitutionData({ ...newInstitutionData, registrationNumber: e.target.value })} className="bg-input-background border-border text-foreground" placeholder="REG-12345" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone" className="text-foreground">Phone</Label>
              <Input id="phone" value={newInstitutionData.phone} onChange={(e) => setNewInstitutionData({ ...newInstitutionData, phone: e.target.value })} className="bg-input-background border-border text-foreground" placeholder="+266 xxxx xxxx" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="address" className="text-foreground">Address</Label>
              <Input id="address" value={newInstitutionData.address} onChange={(e) => setNewInstitutionData({ ...newInstitutionData, address: e.target.value })} className="bg-input-background border-border text-foreground" placeholder="City, Lesotho" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="established" className="text-foreground">Year Established</Label>
              <Input id="established" type="number" value={newInstitutionData.established} onChange={(e) => setNewInstitutionData({ ...newInstitutionData, established: e.target.value })} className="bg-input-background border-border text-foreground" placeholder="e.g., 1975" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="mission" className="text-foreground">Mission Statement</Label>
              <Textarea id="mission" value={newInstitutionData.mission} onChange={(e) => setNewInstitutionData({ ...newInstitutionData, mission: e.target.value })} className="min-h-[60px] bg-input-background border-border text-foreground resize-none" placeholder="Institution's mission..." />
            </div>
            <div className="space-y-2">
              <Label htmlFor="vision" className="text-foreground">Vision Statement</Label>
              <Textarea id="vision" value={newInstitutionData.vision} onChange={(e) => setNewInstitutionData({ ...newInstitutionData, vision: e.target.value })} className="min-h-[60px] bg-input-background border-border text-foreground resize-none" placeholder="Institution's vision..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)} className="border-border text-foreground hover:bg-accent">
              Cancel
            </Button>
            <Button onClick={handleAddInstitution} className="bg-primary text-primary-foreground hover:bg-primary/90">
              <PlusCircle className="h-4 w-4 mr-2" />
              Add Institution
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Institution Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="sm:max-w-[425px] bg-card text-card-foreground">
          <DialogHeader>
            <DialogTitle>Edit Institution</DialogTitle>
            <CardDescription className="text-muted-foreground">Update details for the institution.</CardDescription>
          </DialogHeader>
          {currentInstitution && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="editInstituteName" className="text-right text-foreground">Name</Label>
                <Input id="editInstituteName" value={currentInstitution.instituteName} onChange={(e) => setCurrentInstitution({ ...currentInstitution, instituteName: e.target.value })} className="col-span-3 bg-input-background border-border text-foreground" />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="editEmail" className="text-right text-foreground">Email</Label>
                <Input id="editEmail" type="email" value={currentInstitution.email} onChange={(e) => setCurrentInstitution({ ...currentInstitution, email: e.target.value })} className="col-span-3 bg-input-background border-border text-foreground" />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="editRegistrationNumber" className="text-right text-foreground">Reg. No.</Label>
                <Input id="editRegistrationNumber" value={currentInstitution.registrationNumber} onChange={(e) => setCurrentInstitution({ ...currentInstitution, registrationNumber: e.target.value })} className="col-span-3 bg-input-background border-border text-foreground" />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="editPhone" className="text-right text-foreground">Phone</Label>
                <Input id="editPhone" value={currentInstitution.phone} onChange={(e) => setCurrentInstitution({ ...currentInstitution, phone: e.target.value })} className="col-span-3 bg-input-background border-border text-foreground" />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="editAddress" className="text-right text-foreground">Address</Label>
                <Input id="editAddress" value={currentInstitution.address} onChange={(e) => setCurrentInstitution({ ...currentInstitution, address: e.target.value })} className="col-span-3 bg-input-background border-border text-foreground" />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="editEstablished" className="text-right text-foreground">Established</Label>
                <Input id="editEstablished" type="number" value={currentInstitution.established} onChange={(e) => setCurrentInstitution({ ...currentInstitution, established: e.target.value })} className="col-span-3 bg-input-background border-border text-foreground" />
              </div>
              <div className="grid grid-cols-4 items-start gap-4">
                <Label htmlFor="editMission" className="text-right pt-2 text-foreground">Mission</Label>
                <Textarea id="editMission" value={currentInstitution.mission} onChange={(e) => setCurrentInstitution({ ...currentInstitution, mission: e.target.value })} className="col-span-3 min-h-[80px] bg-input-background border-border text-foreground" />
              </div>
              <div className="grid grid-cols-4 items-start gap-4">
                <Label htmlFor="editVision" className="text-right pt-2 text-foreground">Vision</Label>
                <Textarea id="editVision" value={currentInstitution.vision} onChange={(e) => setCurrentInstitution({ ...currentInstitution, vision: e.target.value })} className="col-span-3 min-h-[80px] bg-input-background border-border text-foreground" />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)} className="border-border text-foreground hover:bg-accent">
              Cancel
            </Button>
            <Button onClick={handleEditInstitution} className="bg-primary text-primary-foreground hover:bg-primary/90">
              <Save className="h-4 w-4 mr-2" />
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
