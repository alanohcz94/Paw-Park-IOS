import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  ReactNode,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiRequest, getApiUrl } from "@/lib/query-client";
import { fetch } from "expo/fetch";

export interface AuthUser {
  id: string;
  displayName: string;
  source?: "replit" | "session" | "local";
}

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  loginWithName: (name: string) => Promise<void>;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function generateId(): string {
  return "usr_" + Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

async function fetchCurrentUser(): Promise<AuthUser | null> {
  try {
    const baseUrl = getApiUrl();
    const url = new URL("/api/auth/user", baseUrl);
    const res = await fetch(url.toString(), { credentials: "include" });
    if (!res.ok) return null;
    const data = await res.json();
    return data as AuthUser | null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadUser = async () => {
    setIsLoading(true);
    try {
      const serverUser = await fetchCurrentUser();
      if (serverUser) {
        setUser(serverUser);
        await AsyncStorage.setItem("pawpark_user_v2", JSON.stringify(serverUser));
        setIsLoading(false);
        return;
      }

      const stored = await AsyncStorage.getItem("pawpark_user_v2");
      if (stored) {
        const localUser: AuthUser = JSON.parse(stored);
        setUser(localUser);
        try {
          await apiRequest("POST", "/api/auth/session", {
            userId: localUser.id,
            displayName: localUser.displayName,
          });
        } catch {}
      }
    } catch {
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUser();
  }, []);

  const loginWithName = async (name: string) => {
    const newUser: AuthUser = {
      id: generateId(),
      displayName: name.trim(),
      source: "local",
    };
    await AsyncStorage.setItem("pawpark_user_v2", JSON.stringify(newUser));
    try {
      await apiRequest("POST", "/api/auth/session", {
        userId: newUser.id,
        displayName: newUser.displayName,
      });
    } catch {}
    setUser(newUser);
  };

  const refreshUser = async () => {
    const serverUser = await fetchCurrentUser();
    if (serverUser) {
      setUser(serverUser);
      await AsyncStorage.setItem("pawpark_user_v2", JSON.stringify(serverUser));
    }
  };

  const logout = async () => {
    try {
      await apiRequest("POST", "/api/auth/logout", {});
    } catch {}
    await AsyncStorage.removeItem("pawpark_user_v2");
    setUser(null);
  };

  const value = useMemo(
    () => ({ user, isLoading, loginWithName, refreshUser, logout }),
    [user, isLoading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
