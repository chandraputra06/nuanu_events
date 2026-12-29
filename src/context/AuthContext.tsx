"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { getMe, login as loginApi, logoutApi } from "@src/lib/api";
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  onAuthLogout,
} from "@src/lib/auth-storage";
import type { AuthUser, LoginRequest } from "@src/types/auth";

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  logoutReason: string | null;
  clearLogoutReason: () => void;
  login: (payload: LoginRequest) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [logoutReason, setLogoutReason] = useState<string | null>(null);

  // Cek sesi saat halaman pertama kali dimuat (termasuk silent refresh jika accessToken expired)
  useEffect(() => {
    let active = true;

    async function bootstrapAuth() {
      const hasAnyToken = Boolean(getAccessToken() || getRefreshToken());
      if (!hasAnyToken) {
        if (active) setIsLoading(false);
        return;
      }

      try {
        const profile = await getMe();
        if (active) setUser(profile);
      } catch {
        clearTokens();
        if (active) setUser(null);
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void bootstrapAuth();
    return () => {
      active = false;
    };
  }, []);

  // Dengarkan event auto-logout saat refresh token gagal
  useEffect(() => {
    return onAuthLogout((reason) => {
      setUser(null);
      setLogoutReason(reason ?? "Sesi telah berakhir. Silakan login kembali.");
      router.replace("/login");
    });
  }, [router]);

  const login = useCallback(
    async (payload: LoginRequest) => {
      const res = await loginApi(payload);
      setLogoutReason(null);
      setUser(res.user);
      router.replace("/");
    },
    [router]
  );

  const logout = useCallback(async () => {
    await logoutApi();
    setUser(null);
    setLogoutReason(null);
    router.replace("/login");
  }, [router]);

  const clearLogoutReason = useCallback(() => setLogoutReason(null), []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: Boolean(user),
        logoutReason,
        clearLogoutReason,
        login,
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
    throw new Error("useAuth harus digunakan di dalam AuthProvider");
  }
  return ctx;
}