/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  testConnection,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  clampString,
  MAX_DISPLAY_NAME_LENGTH,
  MAX_EMAIL_LENGTH,
  MAX_PHONE_LENGTH,
  MAX_PHOTO_URL_LENGTH,
} from '../lib/validationConstants';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  profileReady: boolean;
  profileError: string | null;
  retryProfileSync: () => void;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function resolveProvider(user: User): 'google.com' | 'phone' | 'other' {
  const providerId = user.providerData[0]?.providerId;
  if (providerId === 'google.com') return 'google.com';
  if (providerId === 'phone' || user.phoneNumber) return 'phone';
  return 'other';
}

function buildProfileFields(user: User) {
  const fields: Record<string, string> = {
    provider: resolveProvider(user),
  };

  if (user.displayName?.trim()) {
    fields.displayName = clampString(user.displayName, MAX_DISPLAY_NAME_LENGTH);
  }
  if (user.email?.trim()) {
    fields.email = clampString(user.email, MAX_EMAIL_LENGTH);
  }
  if (user.phoneNumber?.trim()) {
    fields.phoneNumber = clampString(user.phoneNumber, MAX_PHONE_LENGTH);
  }
  if (user.photoURL?.trim()) {
    fields.photoURL = clampString(user.photoURL, MAX_PHOTO_URL_LENGTH);
  }

  return fields;
}

export function clearLocalUserData() {
  try {
    localStorage.removeItem('budgetflow_expenses');
    localStorage.removeItem('budgetflow_budget');
    // Remove any legacy cached keys tied to previous sessions
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('budgetflow_') && key !== 'budgetflow_darkmode') {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((key) => localStorage.removeItem(key));
  } catch {
    // Ignore storage access errors
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [syncAttempt, setSyncAttempt] = useState(0);

  useEffect(() => {
    void testConnection();
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
        setProfileReady(false);
        setProfileError(null);
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;

    let cancelled = false;
    setProfileReady(false);
    setProfileError(null);

    const ensureProfile = async () => {
      const path = `users/${user.uid}`;
      const ref = doc(db, 'users', user.uid);
      const profileFields = buildProfileFields(user);

      try {
        const snap = await getDoc(ref);
        if (cancelled) return;

        if (!snap.exists()) {
          await setDoc(ref, {
            uid: user.uid,
            ...profileFields,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(ref, {
            ...profileFields,
            updatedAt: serverTimestamp(),
          });
        }

        if (!cancelled) {
          setProfileReady(true);
        }
      } catch (error) {
        if (cancelled) return;
        try {
          handleFirestoreError(
            error,
            OperationType.WRITE,
            path
          );
        } catch (wrapped) {
          console.error(wrapped);
        }
        setProfileError(
          error instanceof Error && error.message.includes('offline')
            ? 'Unable to reach your cloud profile. Check your connection and try again.'
            : 'Could not sync your account profile. Please try again.'
        );
      }
    };

    void ensureProfile();

    return () => {
      cancelled = true;
    };
  }, [authReady, user, syncAttempt]);

  const retryProfileSync = useCallback(() => {
    setSyncAttempt((prev) => prev + 1);
  }, []);

  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const logout = useCallback(async () => {
    clearLocalUserData();
    await signOut(auth);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        profileReady,
        profileError,
        retryProfileSync,
        signInWithGoogle,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
