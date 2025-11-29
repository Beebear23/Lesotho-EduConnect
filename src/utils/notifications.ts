import { collection, addDoc, query, where, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';

/**
 * Calculate qualification score for a student based on job requirements
 */
export const calculateStudentScore = (student: any) => {
    // If admin has assigned a score, use that instead
    if (student.qualificationScore !== undefined && student.qualificationScore !== null) {
        return student.qualificationScore;
    }

    // Otherwise, calculate automatically  
    let score = 0;

    // Academic performance (40 points max)
    score += (parseFloat(student.gradeAverage || '0') / 100) * 40;

    // Certificates (30 points max)
    const certificateCount = student.certificates?.length || 0;
    score += Math.min(certificateCount * 10, 30);

    // Work experience (20 points max)
    const hasExperience = student.workExperience || 0;
    score += Math.min(hasExperience * 5, 20);

    // Relevance/Readiness (10 points max)
    if (student.transcripts && student.transcripts.length > 0) {
        score += 10;
    }

    return Math.round(score);
};

/**
 * Notify qualified students about a new job posting
 */
export const notifyQualifiedStudents = async (job: any) => {
    try {
        // Get all students
        const studentsQuery = query(
            collection(db, 'users'),
            where('role', '==', 'student')
        );
        const studentsSnapshot = await getDocs(studentsQuery);

        let notificationCount = 0;

        // Check each student's qualifications
        for (const studentDoc of studentsSnapshot.docs) {
            const student = studentDoc.data();
            const score = calculateStudentScore(student);

            // Only notify if qualified (score >= 60)
            if (score >= 60) {
                await addDoc(collection(db, 'notifications'), {
                    studentId: studentDoc.id,
                    jobId: job.id,
                    jobTitle: job.title,
                    companyName: job.companyName,
                    companyId: job.companyId,
                    message: `New job opportunity: ${job.title} at ${job.companyName}`,
                    type: 'job',
                    read: false,
                    createdAt: new Date().toISOString()
                });
                notificationCount++;
            }
        }

        return notificationCount;
    } catch (error) {
        console.error('Error notifying students:', error);
        throw error;
    }
};

/**
 * Get unread notification count for a student
 */
export const getUnreadCount = async (studentId: string) => {
    try {
        const q = query(
            collection(db, 'notifications'),
            where('studentId', '==', studentId),
            where('read', '==', false)
        );
        const snapshot = await getDocs(q);
        return snapshot.size;
    } catch (error) {
        console.error('Error getting unread count:', error);
        return 0;
    }
};
