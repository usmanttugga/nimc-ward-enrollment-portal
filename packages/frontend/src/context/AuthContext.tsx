import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from 'react';
import apiClient, { setAccessToken } from '../api/client';

export interface UserInfo {
  id: string;
  fullName: string;
  email: string;
  role: 'ADMIN' | 'FEP';
  td: string;
  state: string;
  lga: string;
  ward: string;
  deviceId: string;
}

interface RegisterDto {
  fullName: string;
  email: string;
  password: string;
  td: string;
  state: string;
  lga: string;
  ward: string;
  deviceId: string;
}

interface AuthContextValue {
  user: UserInfo | null;
  loading: boolean;
  login(email: string, password: string): Promise<void>;
  logout(): Promise<void>;
  register(dto: RegisterDto): Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState(true);

  // On mount, try to restore session via refresh token cookie
  useEffect(() => {
    (async () => {
      try {
        const { data } = await apiClient.post<{
          accessToken: string;
          user: UserInfo;
        }>('/auth/refresh');
        setAccessToken(data.accessToken);
        setUser(data.user);
      } catch {
        // No valid session — stay logged out
        setAccessToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function login(email: string, password: string): Promise<void> {
    const { data } = await apiClient.post<{
      accessToken: string;
      user: UserInfo;
    }>('/auth/login', { email, password });
    setAccessToken(data.accessToken);
    setUser(data.user);
  }

  async function logout(): Promise<void> {
    try {
      await apiClient.post('/auth/logout');
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  }

  async function register(dto: RegisterDto): Promise<void> {
    // Account is created in PENDING state — no auto-login
    await apiClient.post('/auth/register', dto);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, register }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
