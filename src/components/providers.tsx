'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useRouter } from 'next/navigation';
import { api, clearSession, getStoredUser, getToken, storeSession, type SessionUser } from '@/lib/api-client';
import type { CartLike } from '@/lib/format';

interface AuthCtx {
  user: SessionUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<SessionUser>;
  register: (name: string, email: string, password: string, phone?: string) => Promise<SessionUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

interface CartCtx {
  cart: CartLike | null;
  count: number;
  refreshCart: () => Promise<void>;
  addToCart: (productId: string, quantity?: number) => Promise<void>;
}

const AuthContext = createContext<AuthCtx | null>(null);
const CartContext = createContext<CartCtx | null>(null);

export function Providers({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<CartLike | null>(null);

  const refreshCart = useCallback(async () => {
    if (!getToken()) {
      setCart(null);
      return;
    }
    try {
      const data = await api<CartLike>('/api/cart');
      setCart(data);
    } catch {
      setCart(null);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const stored = getStoredUser();
    if (stored) setUser(stored);
    if (!getToken()) {
      setLoading(false);
      return;
    }
    try {
      const me = await api<SessionUser>('/api/auth/me');
      setUser(me);
    } catch {
      // token invalid — api() already cleared storage on 401
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    if (user) void refreshCart();
    else setCart(null);
  }, [user, refreshCart]);

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await api<{ token: string } & SessionUser>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      const sessionUser: SessionUser = { id: data.id, name: data.name, email: data.email, role: data.role };
      storeSession(data.token, sessionUser);
      setUser(sessionUser);
      return sessionUser;
    },
    [],
  );

  const register = useCallback(async (name: string, email: string, password: string, phone?: string) => {
    // Register sets an httpOnly cookie; log in right after to obtain a token for the API client.
    await api('/api/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password, phone }) });
    return login(email, password);
  }, [login]);

  const logout = useCallback(async () => {
    try {
      await api('/api/auth/logout', { method: 'POST' });
    } catch {
      // cookie may already be gone
    }
    clearSession();
    setUser(null);
    setCart(null);
    router.push('/');
    router.refresh();
  }, [router]);

  const addToCart = useCallback(
    async (productId: string, quantity = 1) => {
      if (!getToken()) {
        router.push(`/login?next=${encodeURIComponent('/products')}`);
        return;
      }
      await api('/api/cart/items', { method: 'POST', body: JSON.stringify({ productId, quantity }) });
      await refreshCart();
    },
    [refreshCart, router],
  );

  const authValue = useMemo<AuthCtx>(
    () => ({ user, loading, login, register, logout, refreshUser }),
    [user, loading, login, register, logout, refreshUser],
  );
  const cartValue = useMemo<CartCtx>(
    () => ({ cart, count: cart?.itemCount ?? 0, refreshCart, addToCart }),
    [cart, refreshCart, addToCart],
  );

  return (
    <AuthContext.Provider value={authValue}>
      <CartContext.Provider value={cartValue}>{children}</CartContext.Provider>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within Providers');
  return ctx;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within Providers');
  return ctx;
}
