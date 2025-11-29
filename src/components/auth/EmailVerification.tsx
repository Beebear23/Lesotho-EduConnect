import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { sendEmailVerification } from 'firebase/auth';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { toast } from 'sonner@2.0.3';
import { Mail, CheckCircle2 } from 'lucide-react';

export default function EmailVerification() {
  const { currentUser, logout } = useAuth();
  const [resending, setResending] = useState(false);
  const [checking, setChecking] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!currentUser) {
      navigate('/login');
    } else if (currentUser.emailVerified) {
      navigate('/');
    }
  }, [currentUser, navigate]);

  const handleResendEmail = async () => {
    if (!currentUser) return;

    try {
      setResending(true);
      await sendEmailVerification(currentUser);
      toast.success('Verification email sent! Please check your inbox.');
    } catch (error: any) {
      toast.error(error.message || 'Failed to resend email');
    } finally {
      setResending(false);
    }
  };

  const handleCheckVerification = async () => {
    if (!currentUser) return;

    try {
      setChecking(true);
      await currentUser.reload();
      
      if (currentUser.emailVerified) {
        toast.success('Email verified successfully!');
        navigate('/');
      } else {
        toast.error('Email not verified yet. Please check your inbox.');
      }
    } catch (error) {
      toast.error('Failed to check verification status');
    } finally {
      setChecking(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      toast.error('Failed to logout');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4">
            <Mail className="h-8 w-8 text-blue-600" />
          </div>
          <CardTitle>Verify Your Email</CardTitle>
          <CardDescription>
            We've sent a verification link to {currentUser?.email}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2 p-4 bg-blue-50 rounded-lg">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <p className="text-sm">
                  <strong>Step 1:</strong> Check your email inbox (and spam folder)
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <p className="text-sm">
                  <strong>Step 2:</strong> Click the verification link in the email
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <p className="text-sm">
                  <strong>Step 3:</strong> Come back and click "I've verified my email"
                </p>
              </div>
            </div>
          </div>

          <Button 
            className="w-full" 
            onClick={handleCheckVerification}
            disabled={checking}
          >
            {checking ? 'Checking...' : "I've verified my email"}
          </Button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2 text-gray-500">Didn't receive email?</span>
            </div>
          </div>

          <Button 
            variant="outline" 
            className="w-full"
            onClick={handleResendEmail}
            disabled={resending}
          >
            {resending ? 'Sending...' : 'Resend verification email'}
          </Button>

          <Button 
            variant="ghost" 
            className="w-full"
            onClick={handleLogout}
          >
            Logout
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
