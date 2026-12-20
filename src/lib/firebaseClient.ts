import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyBLOYsIKOLTavhXou7TyBiADBcVcDuMSd0',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'farmer-calling-agent.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'farmer-calling-agent',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'farmer-calling-agent.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '864599348933',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:864599348933:web:e86d2fbfd67ad8f0fd42ac',
};

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(app);

export async function signInWithGooglePopup(): Promise<string> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(firebaseAuth, provider);
  return cred.user.getIdToken();
}
