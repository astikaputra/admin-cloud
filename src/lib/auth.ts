'use client';

const TOKEN_KEY = 'cloud_admin_token';
const USER_KEY  = 'cloud_admin_user';

export interface CloudAdmin {
  id: number; name: string; username: string;
  role: string | null;
  menus: string[] | null; // null = superadmin, akses semua menu
}

export function saveToken(token: string) {
  if (typeof window !== 'undefined') localStorage.setItem(TOKEN_KEY, token);
}
export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}
export function clearToken() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }
}
export function isLoggedIn(): boolean { return !!getToken(); }

export function saveUser(user: CloudAdmin) {
  if (typeof window !== 'undefined') localStorage.setItem(USER_KEY, JSON.stringify(user));
}
export function getUser(): CloudAdmin | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
}
export function canAccessMenu(menuKey: string): boolean {
  const user = getUser();
  if (!user) return false;
  return user.menus === null || user.menus.includes(menuKey);
}
