import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from '../firebase.js';

interface DbUser {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

interface AuthContextType {
  user: FirebaseUser | null;
  dbUser: DbUser | null;
  loading: boolean;
  token: string | null;
  getToken: () => Promise<string | null>;
  logout: () => Promise<void>;
  syncDbUser: (firebaseUser: FirebaseUser, displayName?: string) => Promise<DbUser | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [dbUser, setDbUser] = useState<DbUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const getToken = async (): Promise<string | null> => {
    if (!auth.currentUser) return null;
    return await auth.currentUser.getIdToken(true);
  };

  const syncDbUser = async (firebaseUser: FirebaseUser, displayName?: string): Promise<DbUser | null> => {
    try {
      const idToken = await firebaseUser.getIdToken();
      const res = await fetch('/api/auth/sync-user', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify({
          name: displayName || firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User'
        })
      });

      if (!res.ok) {
        throw new Error('Failed to sync user with backend');
      }

      const data = await res.json();
      setDbUser(data.user);
      return data.user;
    } catch (err) {
      console.error('Error syncing user:', err);
      return null;
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setLoading(true);
      if (firebaseUser) {
        setUser(firebaseUser);
        const idToken = await firebaseUser.getIdToken();
        setToken(idToken);
        await syncDbUser(firebaseUser);
      } else {
        setUser(null);
        setDbUser(null);
        setToken(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const logout = async () => {
    setLoading(true);
    await signOut(auth);
    setUser(null);
    setDbUser(null);
    setToken(null);
    setLoading(false);
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      dbUser, 
      loading, 
      token, 
      getToken, 
      logout,
      syncDbUser
    }}>
      {!loading && children}
      {loading && (
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '100vh',
          backgroundColor: '#08090d',
          color: '#f3f4f6'
        }}>
          <div className="spinner" style={{ width: '40px', height: '40px' }} />
        </div>
      )}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
