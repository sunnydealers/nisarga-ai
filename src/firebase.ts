import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getFunctions } from 'firebase/functions';
import { getAnalytics } from 'firebase/analytics';
import { getDatabase } from 'firebase/database';

const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
    measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
    databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const functions = getFunctions(app);
export const analytics = getAnalytics(app);
export const database = getDatabase(app);

// Connect to emulators if needed checking import.meta.env.DEV
if (import.meta.env.DEV) {
    // connectFunctionsEmulator(functions, "localhost", 5001); // We access functions via HTTP URL directly in this app structure, but this helps for onCall
    // connectFirestoreEmulator(db, 'localhost', 8080);
    // Actually, let's keep it simple. If we uncomment firestore emulator, we MUST run it.
    // The user might not be running firestore emulator.
    // Let's NOT uncomment it unless we are sure they run 'firebase emulators:start' which usually starts all.
    // But for the Chat 'Error starting chat', it is the HTTP call that fails.
    // So let's leave this commented for now to avoid 'Firestore connection failed' if they only run functions.
    // Wait, the USER's error is HTTP.
}
