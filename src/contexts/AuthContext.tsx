import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import type { User, RegisterFormData } from '../types/auth';
import { auth, db } from '../lib/firebase';
import { findLocalAccount } from '../lib/localImport';
import { closeUserData } from '../lib/userData';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  /** Verdadeiro até o Firebase dizer se já existe uma sessão aberta. */
  isLoading: boolean;
  login: (email: string, password: string, remember: boolean) => Promise<void>;
  register: (data: RegisterFormData) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

const ERROR_MESSAGES: Record<string, string> = {
  'auth/invalid-credential': 'E-mail ou senha inválidos.',
  'auth/user-not-found': 'E-mail ou senha inválidos.',
  'auth/wrong-password': 'E-mail ou senha inválidos.',
  'auth/invalid-email': 'E-mail inválido.',
  'auth/user-disabled': 'Esta conta foi desativada.',
  'auth/email-already-in-use': 'Este e-mail já tem uma conta na nuvem. Entre com a senha dela ou use "Esqueci a senha".',
  'auth/weak-password': 'A senha precisa ter pelo menos 6 caracteres.',
  'auth/too-many-requests': 'Muitas tentativas. Aguarde alguns minutos e tente de novo.',
  'auth/network-request-failed': 'Sem conexão com a internet. Verifique e tente de novo.',
};

function getErrorCode(error: unknown): string {
  return (error as { code?: string } | null)?.code ?? '';
}

function toFriendlyError(error: unknown): Error {
  const code = getErrorCode(error);
  if (!ERROR_MESSAGES[code]) console.error('Erro de autenticação:', error);
  return new Error(ERROR_MESSAGES[code] ?? `Não foi possível concluir${code ? ` (${code})` : ''}. Tente novamente.`);
}

function toUser(firebaseUser: FirebaseUser, fullName = firebaseUser.displayName ?? ''): User {
  return {
    id: firebaseUser.uid,
    fullName: fullName || firebaseUser.email || 'Usuário',
    email: firebaseUser.email ?? '',
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => onAuthStateChanged(auth, (firebaseUser) => {
    if (!firebaseUser) closeUserData();
    setUser(firebaseUser ? toUser(firebaseUser) : null);
    setIsLoading(false);
  }), []);

  const createAccount = async (email: string, password: string, profile: { fullName: string } & Record<string, unknown>) => {
    const { user: created } = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(created, { displayName: profile.fullName });
    setUser(toUser(created, profile.fullName));
    void setDoc(doc(db, 'lojas', created.uid), { ...profile, email, createdAt: new Date().toISOString() })
      .catch((error) => console.error('Erro ao salvar o perfil:', error));
  };

  const login = async (email: string, password: string, remember: boolean) => {
    const normalizedEmail = email.trim().toLowerCase();
    try {
      await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
      await signInWithEmailAndPassword(auth, normalizedEmail, password);
    } catch (error) {
      // Conta que só existia neste navegador: cria na nuvem com o mesmo e-mail e senha.
      const localAccount = ['auth/invalid-credential', 'auth/user-not-found'].includes(getErrorCode(error))
        ? findLocalAccount(normalizedEmail, password)
        : null;
      if (!localAccount) throw toFriendlyError(error);

      try {
        await createAccount(normalizedEmail, password, { fullName: localAccount.fullName || normalizedEmail });
      } catch (createError) {
        throw toFriendlyError(createError);
      }
    }
  };

  const register = async (data: RegisterFormData) => {
    try {
      await setPersistence(auth, browserLocalPersistence);
      await createAccount(data.email.trim().toLowerCase(), data.password, {
        fullName: data.fullName,
        cpf: data.cpf.replace(/\D/g, ''),
        phone: data.phone,
        address: {
          cep: data.cep,
          street: data.street,
          number: data.number,
          complement: data.complement,
          neighborhood: data.neighborhood,
          city: data.city,
          state: data.state,
        },
      });
    } catch (error) {
      throw toFriendlyError(error);
    }
  };

  const resetPassword = async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email.trim().toLowerCase());
    } catch (error) {
      // Não revela quais e-mails têm conta.
      if (getErrorCode(error) !== 'auth/user-not-found') throw toFriendlyError(error);
    }
  };

  const logout = () => signOut(auth);

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, login, register, resetPassword, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
