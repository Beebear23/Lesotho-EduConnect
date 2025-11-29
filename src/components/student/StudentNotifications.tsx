import { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Bell, BellOff, Briefcase, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';

interface Notification {
    id: string;
    jobId: string;
    jobTitle: string;
    companyName: string;
    message: string;
    read: boolean;
    createdAt: string;
}

export default function StudentNotifications() {
    const { currentUser } = useAuth();
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!currentUser) return;

        const q = query(
            collection(db, 'notifications'),
            where('studentId', '==', currentUser.uid)
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const notifs = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            })) as Notification[];

            // Sort by createdAt in memory (newest first)
            notifs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

            setNotifications(notifs);
            setLoading(false);
        }, (error) => {
            console.error('Error loading notifications:', error);
            toast.error('Failed to load notifications');
            setLoading(false);
        });

        return () => unsubscribe();
    }, [currentUser]);

    const markAsRead = async (notificationId: string) => {
        try {
            await updateDoc(doc(db, 'notifications', notificationId), {
                read: true
            });
        } catch (error) {
            console.error('Error marking notification as read:', error);
        }
    };

    const markAllAsRead = async () => {
        try {
            const unreadNotifs = notifications.filter(n => !n.read);
            await Promise.all(
                unreadNotifs.map(n => updateDoc(doc(db, 'notifications', n.id), { read: true }))
            );
            toast.success('All notifications marked as read');
        } catch (error) {
            toast.error('Failed to mark all as read');
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    const unreadCount = notifications.filter(n => !n.read).length;

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl mb-2 text-foreground">Notifications</h1>
                    <p className="text-muted-foreground">
                        Job opportunities matching your qualifications
                    </p>
                </div>
                {unreadCount > 0 && (
                    <Button onClick={markAllAsRead} variant="outline">
                        <BellOff className="h-4 w-4 mr-2" />
                        Mark All as Read
                    </Button>
                )}
            </div>

            {notifications.length === 0 ? (
                <Card className="border-border bg-card">
                    <CardContent className="text-center py-12">
                        <Bell className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                        <h3 className="mb-2">No notifications yet</h3>
                        <p className="text-muted-foreground">
                            You'll be notified when jobs matching your profile are posted
                        </p>
                    </CardContent>
                </Card>
            ) : (
                <div className="space-y-4">
                    {notifications.map((notification) => (
                        <Card
                            key={notification.id}
                            className={`border-border transition-colors ${!notification.read ? 'bg-blue-50 border-blue-200' : 'bg-card'
                                }`}
                        >
                            <CardHeader>
                                <div className="flex items-start justify-between">
                                    <div className="flex items-start gap-3">
                                        <Briefcase className="h-5 w-5 text-primary mt-1" />
                                        <div>
                                            <CardTitle className="text-lg">{notification.jobTitle}</CardTitle>
                                            <CardDescription className="mt-1">
                                                {notification.companyName}
                                            </CardDescription>
                                        </div>
                                    </div>
                                    {!notification.read && (
                                        <Badge className="bg-blue-600">New</Badge>
                                    )}
                                </div>
                            </CardHeader>
                            <CardContent>
                                <p className="text-sm text-muted-foreground mb-4">
                                    {notification.message}
                                </p>
                                <div className="flex items-center justify-between">
                                    <span className="text-xs text-muted-foreground">
                                        {new Date(notification.createdAt).toLocaleDateString()} at{' '}
                                        {new Date(notification.createdAt).toLocaleTimeString()}
                                    </span>
                                    <div className="flex gap-2">
                                        {!notification.read && (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => markAsRead(notification.id)}
                                            >
                                                Mark as Read
                                            </Button>
                                        )}
                                        <Button size="sm" asChild>
                                            <Link
                                                to="/student/jobs"
                                                onClick={() => !notification.read && markAsRead(notification.id)}
                                            >
                                                <ExternalLink className="h-4 w-4 mr-1" />
                                                View Job
                                            </Link>
                                        </Button>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}
