import { useEffect, useState } from 'react';
import { collection, getDocs, doc, updateDoc, deleteDoc, query, where } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Input } from '../ui/input';
import { toast } from 'sonner';
import { Briefcase, Search, CheckCircle2, XCircle, Trash2 } from 'lucide-react';

interface Company {
  id: string;
  companyName: string;
  email: string;
  industry: string;
  companySize: string;
  phone: string;
  status: 'pending' | 'active' | 'suspended';
}

export default function ManageCompanies() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCompanies();
  }, []);

  const loadCompanies = async () => {
    try {
      const q = query(collection(db, 'users'), where('role', '==', 'company'));
      const snapshot = await getDocs(q);
      setCompanies(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Company[]);
    } catch (error) {
      console.error('Error loading companies:', error);
      toast.error('Failed to load companies');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id: string) => {
    try {
      await updateDoc(doc(db, 'users', id), { status: 'active' });
      toast.success('Company approved');
      loadCompanies();
    } catch (error) {
      toast.error('Failed to approve company');
    }
  };

  const handleSuspend = async (id: string) => {
    try {
      await updateDoc(doc(db, 'users', id), { status: 'suspended' });
      toast.success('Company suspended');
      loadCompanies();
    } catch (error) {
      toast.error('Failed to suspend company');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure? This action cannot be undone.')) return;
    
    try {
      await deleteDoc(doc(db, 'users', id));
      toast.success('Company deleted');
      loadCompanies();
    } catch (error) {
      toast.error('Failed to delete company');
    }
  };

  const filteredCompanies = companies.filter(company =>
    company.companyName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    company.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600"></div>
    </div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl mb-2 text-foreground">Manage Companies</h1>
        <p className="text-muted-foreground">Approve and manage company accounts</p>
      </div>

      <Card className="border-border bg-card text-card-foreground">
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search companies..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-input-background border-border text-foreground"
            />
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4">
        {filteredCompanies.length === 0 && !loading ? (
          <p className="text-center text-muted-foreground col-span-full">No company accounts found matching your search.</p>
        ) : (
          filteredCompanies.map((company) => (
            <Card key={company.id} className="shadow-sm border-border bg-card text-card-foreground">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                    <Briefcase className="h-6 w-6 text-primary mt-1" />
                  <div>
                      <CardTitle className="text-lg">{company.companyName}</CardTitle>
                      <CardDescription className="text-muted-foreground">{company.email}</CardDescription>
                  </div>
                </div>
                <Badge variant={company.status === 'active' ? 'default' : company.status === 'pending' ? 'secondary' : 'destructive'}>
                  {company.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
                <div className="grid md:grid-cols-3 gap-4 mb-4 text-sm">
                <div>
                    <p className="text-muted-foreground">Industry</p>
                    <p className="font-medium">{company.industry}</p>
                </div>
                <div>
                    <p className="text-muted-foreground">Company Size</p>
                    <p className="font-medium">{company.companySize}</p>
                </div>
                <div>
                    <p className="text-muted-foreground">Phone</p>
                    <p className="font-medium">{company.phone}</p>
                </div>
              </div>

                <div className="flex gap-2 justify-end mt-4">
                {company.status === 'pending' && (
                    <Button size="sm" onClick={() => handleApprove(company.id)} className="bg-primary text-primary-foreground hover:bg-primary/90">
                    <CheckCircle2 className="h-4 w-4 mr-2" />
                    Approve
                  </Button>
                )}
                {company.status === 'active' && (
                    <Button size="sm" variant="outline" onClick={() => handleSuspend(company.id)} className="border-secondary text-secondary-foreground hover:bg-secondary/10">
                    <XCircle className="h-4 w-4 mr-2" />
                    Suspend
                  </Button>
                )}
                <Button size="sm" variant="destructive" onClick={() => handleDelete(company.id)}>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </Button>
              </div>
            </CardContent>
          </Card>
          ))
        )}
      </div>
    </div>
  );
}
