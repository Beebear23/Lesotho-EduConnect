import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// Firebase configuration from environment variables
// Create a .env file in the root directory with these variables:
// VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN, etc.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyBsMgcpvJltMVyAFAsSI-HlUSLu7_Bhw7o",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "career-90310.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "career-90310",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "career-90310.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "459019688296",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:459019688296:web:f4dffc78660c8884a25edd",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-BRJGV769HD"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;
