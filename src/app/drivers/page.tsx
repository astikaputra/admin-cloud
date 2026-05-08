'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import CloudNav from '@/components/CloudNav';
import { cloudApi } from '@/lib/api';
import { isLoggedIn } from '@/lib/auth';
import type { Driver } from '@/lib/types';

const CAT_LABEL: Record<string, string> = { transup:'Trans-UP', pickup:'Pick-UP', ojek:'Ojek', sewa:'Sewa Motor' };
const EMPTY = { code:'', name:'', phone:'', category:'transup', joined_at:'' };

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="text-xs font-medium text-gray-600 block mb-1">{label}</label>{children}</div>;
}

export default function DriversPage() {
  const router = useRouter();
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [modal, setModal]     = useState<Driver | null | 'new'>(null);
  const [form, setForm]       = useState<any>({ ...EMPTY });
  const [saving, setSaving]   = useState(false);
  const [error, setError]     = useState('');
  const [filter, setFilter]   = useState('');

  const load = useCallback(async () => {
    const { data } = await cloudApi.get('/admin/drivers');
    setDrivers(data);
  }, []);

  useEffect(() => {
    if (!isLoggedIn()) { router.replace('/login'); return; }
    load();
  }, [router, load]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault(); setError(''); setSaving(true);
    try {
      if (form.id) { await cloudApi.patch(`/admin/drivers/${form.id}`, form); }
      else { await cloudApi.post('/admin/drivers', form); }
      setModal(null); load();
    } catch (e: any) { setError(e.response?.data?.error ?? 'Gagal menyimpan'); }
    finally { setSaving(false); }
  }

  async function handleSuspend() {
    if (!form.id || !confirm('Suspend driver ini?')) return;
    await cloudApi.delete(`/admin/drivers/${form.id}`); setModal(null); load();
  }

  const shown = filter ? drivers.filter(d => d.category === filter) : drivers;

  return (
    <div className="min-h-screen bg-gray-50">
      <CloudNav />
      <main className="max-w-4xl mx-auto p-6">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-semibold">Manajemen Driver</h1>
          <button onClick={() => { setForm({ ...EMPTY }); setError(''); setModal('new'); }}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">+ Tambah Driver</button>
        </div>

        <div className="flex gap-2 mb-4">
          {['','transup','pickup','ojek','sewa'].map(c => (
            <button key={c} onClick={() => setFilter(c)}
              className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${filter === c ? 'bg-gray-800 text-white' : 'border-gray-300 text-gray-600 hover:bg-gray-100'}`}>
              {c ? CAT_LABEL[c] : `Semua (${drivers.length})`}
            </button>
          ))}
        </div>

        <div className="bg-white border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-3 text-left">Kode</th>
                <th className="px-4 py-3 text-left">Nama</th>
                <th className="px-4 py-3 text-left">Kategori</th>
                <th className="px-4 py-3 text-left">HP</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {shown.map(d => (
                <tr key={d.id} className={`hover:bg-gray-50 ${d.status === 'suspended' ? 'opacity-50' : ''}`}>
                  <td className="px-4 py-3 font-mono text-xs">{d.code}</td>
                  <td className="px-4 py-3 font-medium">{d.name}</td>
                  <td className="px-4 py-3 text-xs">{CAT_LABEL[d.category] ?? d.category}</td>
                  <td className="px-4 py-3 text-xs text-gray-500">{d.phone ?? '—'}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${d.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                      {d.status === 'active' ? 'Aktif' : 'Suspend'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => { setForm({ ...d }); setError(''); setModal(d); }} className="text-xs text-blue-600 hover:underline">Edit</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>

      {modal !== null && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-7 w-full max-w-sm shadow-xl">
            <h2 className="font-semibold text-lg mb-5">{form.id ? 'Edit' : 'Tambah'} Driver</h2>
            <form onSubmit={handleSave} className="space-y-4">
              {error && <div className="bg-red-50 text-red-700 text-sm p-3 rounded-lg">{error}</div>}
              <F label="Kode *"><input type="text" value={form.code} onChange={e => setForm((f: any) => ({ ...f, code: e.target.value }))} className="w-full border rounded-lg px-3 py-2 text-sm font-mono" placeholder="D001" required disabled={!!form.id} autoFocus /></F>
              <F label="Nama *"><input type="text" value={form.name} onChange={e => setForm((f: any) => ({ ...f, name: e.target.value }))} className="w-full border rounded-lg px-3 py-2 text-sm" required /></F>
              <F label="No. HP"><input type="tel" value={form.phone ?? ''} onChange={e => setForm((f: any) => ({ ...f, phone: e.target.value }))} className="w-full border rounded-lg px-3 py-2 text-sm" /></F>
              <F label="Kategori *">
                <select value={form.category} onChange={e => setForm((f: any) => ({ ...f, category: e.target.value }))} className="w-full border rounded-lg px-3 py-2 text-sm">
                  {Object.entries(CAT_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </F>
              <div className="flex gap-2 pt-1">
                <button type="submit" disabled={saving} className="flex-1 bg-blue-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-blue-700 disabled:bg-gray-300">{saving ? 'Menyimpan...' : form.id ? 'Simpan' : 'Tambah'}</button>
                {form.id && <button type="button" onClick={handleSuspend} className="px-4 border border-red-200 text-red-600 rounded-xl text-sm hover:bg-red-50">Suspend</button>}
                <button type="button" onClick={() => setModal(null)} className="px-4 border rounded-xl text-sm">Batal</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
