# Career Guidance and Employment Integration Platform

A comprehensive platform connecting high school students with higher learning institutions in Lesotho and facilitating career placement after graduation.

## Features

### User Roles

1. **Students**
   - Browse and search courses from institutions
   - Apply for up to 2 courses per institution
   - Upload transcripts and certificates
   - Browse and apply for job opportunities
   - Track application status in real-time

2. **Institutions**
   - Manage course offerings
   - Review and process student applications
   - Accept/reject applications with waiting list management
   - View institution statistics

3. **Companies**
   - Post job opportunities
   - Review applicant qualifications
   - Filter candidates based on transcripts and grades
   - Manage application status

4. **Admin**
   - Approve/reject institution and company registrations
   - Monitor platform statistics
   - View all users and activities
   - Generate reports

## Tech Stack

- **Frontend**: React.js with TypeScript
- **Routing**: React Router v6
- **Styling**: Tailwind CSS v4.0
- **UI Components**: shadcn/ui
- **Backend**: Firebase/Firestore
- **Authentication**: Firebase Auth with email verification
- **Storage**: Firebase Storage (for documents)
- **Real-time Data**: Firestore onSnapshot listeners

## Setup Instructions

### 1. Firebase Configuration

1. Create a Firebase project at [Firebase Console](https://console.firebase.google.com/)
2. Enable Authentication > Email/Password sign-in method
3. Create a Firestore database
4. Enable Firebase Storage
5. Copy your Firebase config and update `/lib/firebase.ts`:

```typescript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

### 2. Firestore Database Structure

#### Collections:

**users** - Stores all user profiles
```typescript
{
  email: string;
  role: 'admin' | 'student' | 'institute' | 'company';
  status: 'pending' | 'active' | 'rejected';
  createdAt: string;
  emailVerified: boolean;
  // Role-specific fields...
}
```

**courses** - Course offerings from institutions
```typescript
{
  instituteId: string;
  instituteName: string;
  courseName: string;
  faculty: string;
  duration: string;
  minGrade: string;
  description: string;
  intakeDate: string;
  status: 'active' | 'inactive';
  createdAt: string;
}
```

**applications** - Student course applications
```typescript
{
  studentId: string;
  studentName: string;
  studentEmail: string;
  courseId: string;
  courseName: string;
  instituteId: string;
  instituteName: string;
  faculty: string;
  status: 'pending' | 'accepted' | 'rejected' | 'waitlist';
  gradeAverage: string;
  createdAt: string;
  updatedAt: string;
}
```

**jobs** - Job postings from companies
```typescript
{
  companyId: string;
  companyName: string;
  title: string;
  description: string;
  type: 'Full-time' | 'Part-time' | 'Contract' | 'Internship';
  location: string;
  salary: string;
  requirements: string;
  deadline: string;
  status: 'active' | 'closed' | 'draft';
  createdAt: string;
  updatedAt: string;
}
```

**jobApplications** - Job applications from students
```typescript
{
  studentId: string;
  studentName: string;
  studentEmail: string;
  jobId: string;
  jobTitle: string;
  companyId: string;
  companyName: string;
  status: 'pending' | 'accepted' | 'rejected';
  gradeAverage: string;
  transcripts: string[];
  certificates: string[];
  createdAt: string;
}
```

### 3. Firestore Security Rules

Update your Firestore security rules:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Helper functions
    function isAuthenticated() {
      return request.auth != null;
    }
    
    function isOwner(userId) {
      return request.auth.uid == userId;
    }
    
    function hasRole(role) {
      return isAuthenticated() && 
             get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == role;
    }
    
    function isActive() {
      return isAuthenticated() && 
             get(/databases/$(database)/documents/users/$(request.auth.uid)).data.status == 'active';
    }
    
    // Users collection
    match /users/{userId} {
      allow read: if isAuthenticated();
      allow create: if isAuthenticated();
      allow update: if isOwner(userId) || hasRole('admin');
      allow delete: if hasRole('admin');
    }
    
    // Courses collection
    match /courses/{courseId} {
      allow read: if isAuthenticated();
      allow create: if hasRole('institute') && isActive();
      allow update: if hasRole('institute') && isActive() && 
                      resource.data.instituteId == request.auth.uid;
      allow delete: if hasRole('institute') && 
                      resource.data.instituteId == request.auth.uid;
    }
    
    // Applications collection
    match /applications/{applicationId} {
      allow read: if isAuthenticated();
      allow create: if hasRole('student') && isActive();
      allow update: if (hasRole('student') && resource.data.studentId == request.auth.uid) ||
                      (hasRole('institute') && resource.data.instituteId == request.auth.uid) ||
                      hasRole('admin');
      allow delete: if hasRole('admin');
    }
    
    // Jobs collection
    match /jobs/{jobId} {
      allow read: if isAuthenticated();
      allow create: if hasRole('company') && isActive();
      allow update: if hasRole('company') && 
                      resource.data.companyId == request.auth.uid;
      allow delete: if hasRole('company') && 
                      resource.data.companyId == request.auth.uid;
    }
    
    // Job Applications collection
    match /jobApplications/{applicationId} {
      allow read: if isAuthenticated();
      allow create: if hasRole('student') && isActive();
      allow update: if (hasRole('student') && resource.data.studentId == request.auth.uid) ||
                      (hasRole('company') && resource.data.companyId == request.auth.uid) ||
                      hasRole('admin');
      allow delete: if hasRole('admin');
    }
  }
}
```

### 4. Firebase Storage Rules

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /transcripts/{userId}/{fileName} {
      allow read: if request.auth != null;
      allow write: if request.auth.uid == userId;
    }
    
    match /certificates/{userId}/{fileName} {
      allow read: if request.auth != null;
      allow write: if request.auth.uid == userId;
    }
  }
}
```

### 5. Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

## Key Features Implemented

### Real-time Data Synchronization
- All data updates in real-time using Firestore's `onSnapshot` listeners
- No hardcoded or mock data - everything comes from Firebase

### Dark Theme
- Full dark mode implementation using Tailwind CSS
- Theme-aware color tokens for consistent styling
- Proper contrast ratios for accessibility

### Email Verification
- Required for all new user registrations
- Users must verify email before accessing dashboard

### Application Limits
- Students can apply for maximum 2 courses per institution
- Prevents duplicate applications

### Waiting List Management
- When student chooses between multiple acceptances
- Automatically handles waiting list logic

### Job Filtering
- Jobs filtered based on student qualifications
- Requires transcripts upload to apply

### Status Management
- Institutions and companies require admin approval
- Real-time status updates

## Project Structure

```
/
├── components/
│   ├── admin/          # Admin dashboard components
│   ├── company/        # Company dashboard components  
│   ├── institute/      # Institution dashboard components
│   ├── student/        # Student dashboard components
│   ├── auth/           # Authentication components
│   └── ui/             # shadcn/ui components
├── contexts/
│   └── AuthContext.tsx # Authentication context
├── hooks/
│   └── useFirestore.ts # Custom Firestore hooks
├── lib/
│   └── firebase.ts     # Firebase configuration
└── styles/
    └── globals.css     # Global styles and theme
```

## Deployment

### Recommended Platforms
- **Vercel** (Recommended)
- **Netlify**
- **Firebase Hosting**
- **AWS Amplify**

### Build Command
```bash
npm run build
```

### Environment Variables
Make sure to set up your Firebase config as environment variables in your deployment platform.

## GitHub Repository Setup

```bash
# Initialize git
git init

# Add all files
git add .

# Commit
git commit -m "Initial commit: Career Guidance Platform"

# Add remote
git remote add origin YOUR_GITHUB_REPO_URL

# Push
git push -u origin main
```

## License

This project is created for educational purposes as part of a web development course assignment.

## Support

For issues or questions, please create an issue in the GitHub repository.
