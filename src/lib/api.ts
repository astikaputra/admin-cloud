import axios from 'axios';

export const cloudApi = axios.create({
  baseURL: process.env.NEXT_PUBLIC_CLOUD_API_URL,
  headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
});

// Attach JWT token on every request
cloudApi.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('cloud_admin_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Redirect to login on 401
cloudApi.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('cloud_admin_token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export function fmtRp(n: number | string | null | undefined) {
  const v = Number(n);
  return 'Rp ' + (isNaN(v) ? 0 : v).toLocaleString('id-ID');
}

export function fmtDt(s: string | null | undefined) {
  if (!s) return '—';
  return new Date(s).toLocaleString('id-ID', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export async function downloadWithAuth(url: string, filename: string) {
  const token = localStorage.getItem('cloud_admin_token') ?? '';
  const res   = await fetch(`${process.env.NEXT_PUBLIC_CLOUD_API_URL}${url}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Download failed');
  const blob = await res.blob();
  const a    = document.createElement('a');
  a.href     = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}
