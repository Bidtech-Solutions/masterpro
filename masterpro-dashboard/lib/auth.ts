"use client";

import { createContext, useContext } from "react";

import type { User } from "@/types/user";

interface AuthState {
  user: User | null;
  loading: boolean;
  logout: () => Promise<void>;
  reload: () => Promise<void>;
}

export const AuthContext = createContext<AuthState | null>(null);

/** Akses pengguna login di halaman aplikasi yang memerlukan sesi. */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth harus dipakai di dalam layout dashboard");
  return ctx;
}

/** Memenuhi aturan password sambil memakai 128 bit acak untuk tiap password. */
export function generateInitialPassword(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return `Aa1!${Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}
