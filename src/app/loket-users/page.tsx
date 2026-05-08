'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import CloudNav from '@/components/CloudNav';
import { cloudApi } from '@/lib/api';
import { isLoggedIn } from '@/lib/auth';
import type { LoketUser } from '@/lib/types';

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="text-xs font-medium text-gray-600 block mb-1">{label}</label>{children}</div>;
}

export default function LoketUsersPage() {
  const router = useRouter();
  const [users, setUsers]         = useState<LoketUser[]>([]);
  const [counters, setCounters]   = useState<any[]>([]);
  const [modal, setModal]         = useState<LoketUser | null | 'new'>(null);
  const [form, setForm]           = useState<any>({ name:'', username:'', password:'', counter_id:'', is_active: true });
  const [saving, setSaving]       = useState(false);
  const [error, setError]         = useState('');

  const load = useCallback(async () => {
    const [u, c] = await Promise.all([
      cloudApi.get('/admin/loket-users'),
      cloudApi.get('/admin/price-lists').catch(() => ({ data: [] })), // counters dari API sendiri jika ada
    ]);
    setUsers(u.data);
    // Ambil distinct counter dari loket users
    const ctrSet = new Set(u.data.map((x: any) => x.counter_id).filter(Boolean));
    setCounters([...ctrSet].map(id => ({ id, label: `C${id}` })));
  }, []);

  useEffect(() => {
    if (!isLoggedIn()) { router.replace('/login'); return; }
    load();
    // Load counters dari API price-lists endpoint counters tidak ada, buat manual
    cloudApi.get('/admin/loket-users').then(({ data }) => {
      const seen = new Map<number, string>();
      data.forEach((u: any) => { if (u.counter_id && u.counter) seen.set(u.counter_id, u.counter.label); });
      setCounters(Array.from(seen.entries()).map(([id, label]) => ({ id, label })));
    }).catch(() => {});
  }, [router, load]);

  function openCreate() { setForm({ name:'', username:'', password:'', counter_id:'', is_active: true }); setError(''); setModal('new'); }
  function openEdit(u: LoketUser) { setForm({ ...u, password: '' }); setError(''); setModal(u); }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault(); setError(''); setSaving(true);
    try {
      const payload = { ...form, counter_id: form.counter_id ? Number(form.counter_id) : null };
      if (!form.id) { await cloudApi.post('/admin/loket-users', payload); }
      else {
        const p: any = { ...payload };
        if (!p.password) delete p.password;
        await cloudApi.patch(`/admin/loket-users/${form.id}`, p);
      }
      setModal(null); load();
    } catch (e: any) {
      const msg = e.response?.data?.message ?? e.response?.data?.error ?? 'Gagal menyimpan';
      setError(typeof msg === 'object' ? Object.values(msg).flat().join(', ') : msg);
    } finally { setSaving(false); }
  }

  async function handleDelete() {
    if (!form.id || !confirm(`Nonaktifkan user "${form.name}"?`)) return;
    await cloudApi.delete(`/admin/loket-users/${form.id}`); setModal(null); load();
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <CloudNav />
      <main className="max-w-3xl mx-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-semibold">User Loket</h1>
          <button onClick={openCreate} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">+ Tambah User</button>
        </div>
        <div className="bg-white border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-3 text-left">Nama</th>
                <th className="px-4 py-3 text-left">Username</th>
                <th className="px-4 py-3 text-left">Counter</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {users.map(u => (
                <tr key={u.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{u.name}</td>
                  <td className="px-4 py-3 font-mono text-xs">{u.username}</td>
                  <td className="px-4 py-3 text-xs">{u.counter_id ? `Counter ${u.counter_id}` : <span className="italic text-gray-400">Belum ditugaskan</span>}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${u.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {u.is_active ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right"><button onClick={() => openEdit(u)} className="text-xs text-blue-600 hover:underline">Edit</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>

      {modal !== null && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-7 w-full max-w-sm shadow-xl">
            <h2 className="font-semibold text-lg mb-5">{form.id ? 'Edit' : 'Tambah'} User Loket</h2>
            <form onSubmit={handleSave} className="space-y-4">
              {error && <div className="bg-red-50 text-red-700 text-sm p-3 rounded-lg">{error}</div>}
              <F label="Nama *"><input type="text" value={form.name} onChange={e => setForm((f: any) => ({ ...f, name: e.target.value }))} className="w-full border rounded-lg px-3 py-2 text-sm" required autoFocus /></F>
              <F label="Username *"><input type="text" value={form.username} onChange={e => setForm((f: any) => ({ ...f, username: e.target.value }))} className="w-full border rounded-lg px-3 py-2 text-sm font-mono" required autoComplete="off" /></F>
              <F label={form.id ? 'Password (kosongkan jika tidak diubah)' : 'Password *'}>
                <input type="password" value={form.password} onChange={e => setForm((f: any) => ({ ...f, password: e.target.value }))} className="w-full border rounded-lg px-3 py-2 text-sm" required={!form.id} autoComplete="new-password" />
              </F>
              <F label="Counter">
                <select value={String(form.counter_id ?? '')} onChange={e => setForm((f: any) => ({ ...f, counter_id: e.target.value }))} className="w-full border rounded-lg px-3 py-2 text-sm">
                  <option value="">— Belum ditugaskan —</option>
                  {[1,2,3,4].map(n => <option key={n} value={String(n)}>Counter C{n}</option>)}
                </select>
              </F>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="active" checked={form.is_active} onChange={e => setForm((f: any) => ({ ...f, is_active: e.target.checked }))} className="rounded" />
                <label htmlFor="active" className="text-sm">Akun aktif</label>
              </div>
              <div className="flex gap-2 pt-1">
                <button type="submit" disabled={saving} className="flex-1 bg-blue-600 text-white py-2.5 rounded-xl text-sm font-medium disabled:bg-gray-300">{saving ? 'Menyimpan...' : form.id ? 'Simpan' : 'Tambah'}</button>
                {form.id && <button type="button" onClick={handleDelete} className="px-4 border border-red-200 text-red-600 rounded-xl text-sm hover:bg-red-50">Hapus</button>}
                <button type="button" onClick={() => setModal(null)} className="px-4 border rounded-xl text-sm">Batal</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
