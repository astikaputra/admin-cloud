'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import CloudNav from '@/components/CloudNav';
import { cloudApi } from '@/lib/api';
import { isLoggedIn } from '@/lib/auth';
import { MENU_LABELS, type Role } from '@/lib/types';

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="text-xs font-medium text-gray-600 block mb-1">{label}</label>{children}</div>;
}

export default function RolesPage() {
  const router = useRouter();
  const [roles, setRoles]     = useState<Role[]>([]);
  const [menuOptions, setMenuOptions] = useState<string[]>([]);
  const [modal, setModal]     = useState<Role | null | 'new'>(null);
  const [form, setForm]       = useState<any>({ name: '', menus: [] as string[] });
  const [saving, setSaving]   = useState(false);
  const [error, setError]     = useState('');

  const load = useCallback(async () => {
    const { data } = await cloudApi.get('/admin/roles');
    setRoles(data);
  }, []);

  useEffect(() => {
    if (!isLoggedIn()) { router.replace('/login'); return; }
    load();
    cloudApi.get('/admin/menu-options').then(({ data }) => setMenuOptions(data)).catch(() => {});
  }, [router, load]);

  function openCreate() { setForm({ name: '', menus: [] }); setError(''); setModal('new'); }
  function openEdit(r: Role) { setForm({ ...r }); setError(''); setModal(r); }

  function toggleMenu(key: string) {
    setForm((f: any) => ({
      ...f,
      menus: f.menus.includes(key) ? f.menus.filter((m: string) => m !== key) : [...f.menus, key],
    }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault(); setError(''); setSaving(true);
    try {
      const payload = { name: form.name, menus: form.menus };
      if (!form.id) { await cloudApi.post('/admin/roles', payload); }
      else { await cloudApi.patch(`/admin/roles/${form.id}`, payload); }
      setModal(null); load();
    } catch (e: any) {
      const msg = e.response?.data?.message ?? e.response?.data?.error ?? 'Gagal menyimpan';
      setError(typeof msg === 'object' ? Object.values(msg).flat().join(', ') : msg);
    } finally { setSaving(false); }
  }

  async function handleDelete() {
    if (!form.id || !confirm(`Hapus role "${form.name}"? User dengan role ini akan kehilangan akses menu.`)) return;
    await cloudApi.delete(`/admin/roles/${form.id}`); setModal(null); load();
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <CloudNav />
      <main className="max-w-3xl mx-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-semibold">Role</h1>
          <button onClick={openCreate} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">+ Tambah Role</button>
        </div>
        <div className="bg-white border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-3 text-left">Nama Role</th>
                <th className="px-4 py-3 text-left">Akses Menu</th>
                <th className="px-4 py-3 text-right">User</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {roles.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-400">Belum ada role.</td></tr>
              ) : roles.map(r => (
                <tr key={r.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{r.name}</td>
                  <td className="px-4 py-3 text-xs text-gray-500">
                    {r.menus.map(m => MENU_LABELS[m] ?? m).join(', ')}
                  </td>
                  <td className="px-4 py-3 text-right">{r.admin_users_count ?? 0}</td>
                  <td className="px-4 py-3 text-right"><button onClick={() => openEdit(r)} className="text-xs text-blue-600 hover:underline">Edit</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>

      {modal !== null && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-7 w-full max-w-md shadow-xl">
            <h2 className="font-semibold text-lg mb-5">{form.id ? 'Edit' : 'Tambah'} Role</h2>
            <form onSubmit={handleSave} className="space-y-4">
              {error && <div className="bg-red-50 text-red-700 text-sm p-3 rounded-lg">{error}</div>}
              <F label="Nama Role *">
                <input type="text" value={form.name} onChange={e => setForm((f: any) => ({ ...f, name: e.target.value }))}
                  className="w-full border rounded-lg px-3 py-2 text-sm" required autoFocus />
              </F>
              <F label="Akses Menu">
                <div className="grid grid-cols-2 gap-2 border rounded-lg p-3 max-h-64 overflow-y-auto">
                  {menuOptions.map(key => (
                    <label key={key} className="flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={form.menus.includes(key)} onChange={() => toggleMenu(key)} className="rounded" />
                      {MENU_LABELS[key] ?? key}
                    </label>
                  ))}
                </div>
              </F>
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
