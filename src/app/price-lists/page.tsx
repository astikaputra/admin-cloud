'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import CloudNav from '@/components/CloudNav';
import { cloudApi, fmtRp } from '@/lib/api';
import { isLoggedIn } from '@/lib/auth';
import type { PriceList } from '@/lib/types';

const CATS = ['transup','pickup','ojek','sewa'] as const;
const CAT_LABEL: Record<string, string> = { transup:'Trans-UP', pickup:'Pick-UP', ojek:'Ojek', sewa:'Sewa Motor' };
const EMPTY: Partial<PriceList> = { category: 'transup', sub_type: '', name: '', price: 0, port_management_fee: 0, is_active: true, sort_order: 0 };

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="text-xs font-medium text-gray-600 block mb-1">{label}</label>{children}</div>;
}

export default function PriceListsPage() {
  const router = useRouter();
  const [items, setItems]     = useState<PriceList[]>([]);
  const [tab, setTab]         = useState<string>('transup');
  const [modal, setModal]     = useState<Partial<PriceList> | null>(null);
  const [form, setForm]       = useState<any>({ ...EMPTY });
  const [saving, setSaving]   = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError]     = useState('');

  const load = useCallback(async () => {
    const { data } = await cloudApi.get('/admin/price-lists');
    setItems(data);
  }, []);

  useEffect(() => {
    if (!isLoggedIn()) { router.replace('/login'); return; }
    load();
  }, [router, load]);

  function openCreate() { setForm({ ...EMPTY, category: tab }); setError(''); setModal({}); }
  function openEdit(p: PriceList) { setForm({ ...p }); setError(''); setModal(p); }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault(); setError(''); setSaving(true);
    try {
      const payload = { ...form, price: Number(form.price), port_management_fee: Number(form.port_management_fee) || 0, sort_order: Number(form.sort_order) || 0 };
      if (form.id) { await cloudApi.put(`/admin/price-lists/${form.id}`, payload); }
      else { await cloudApi.post('/admin/price-lists', payload); }
      setModal(null); load();
    } catch (e: any) { setError(e.response?.data?.error ?? 'Gagal menyimpan'); }
    finally { setSaving(false); }
  }

  async function handleDelete() {
    if (!form.id || !confirm('Hapus harga ini?')) return;
    await cloudApi.delete(`/admin/price-lists/${form.id}`); setModal(null); load();
  }

  async function handleBulkSync() {
    if (!confirm('Push semua harga aktif ke semua gateway?')) return;
    setSyncing(true);
    try {
      const { data } = await cloudApi.post('/admin/price-lists/bulk-sync');
      const ok = data.results.filter((r: any) => r.ok).length;
      alert(`Sync selesai: ${ok}/${data.total_gateways} gateway berhasil.`);
    } catch { alert('Sync gagal.'); } finally { setSyncing(false); }
  }

  const tabItems = items.filter(i => i.category === tab);

  return (
    <div className="min-h-screen bg-gray-50">
      <CloudNav />
      <main className="max-w-5xl mx-auto p-6">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-semibold">Master Data Harga</h1>
          <div className="flex gap-2">
            <button onClick={handleBulkSync} disabled={syncing}
              className="px-4 py-2 border border-blue-300 text-blue-700 rounded-lg text-sm hover:bg-blue-50 disabled:opacity-50">
              {syncing ? 'Menyinkron...' : '↑ Sync ke Gateway'}
            </button>
            <button onClick={openCreate} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
              + Tambah Harga
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-white border rounded-xl p-1 w-fit mb-4">
          {CATS.map(c => (
            <button key={c} onClick={() => setTab(c)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${tab === c ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
              {CAT_LABEL[c]} <span className="opacity-70 text-xs ml-1">({items.filter(i => i.category === c).length})</span>
            </button>
          ))}
        </div>

        {/* Table */}
        <div className="bg-white border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-3 text-left">Nama</th>
                <th className="px-4 py-3 text-left">Jenis</th>
                <th className="px-4 py-3 text-right">Harga</th>
                <th className="px-4 py-3 text-right">Biaya Pelabuhan</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-center">Urutan</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {tabItems.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">Belum ada data.</td></tr>
              ) : tabItems.map(p => (
                <tr key={p.id} className={`hover:bg-gray-50 ${!p.is_active ? 'opacity-50' : ''}`}>
                  <td className="px-4 py-3 font-medium">{p.name}</td>
                  <td className="px-4 py-3 text-xs text-gray-500">{p.sub_type}</td>
                  <td className="px-4 py-3 text-right font-semibold">{fmtRp(p.price)}</td>
                  <td className="px-4 py-3 text-right text-orange-600">{p.port_management_fee ? fmtRp(p.port_management_fee) : '—'}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${p.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {p.is_active ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center text-gray-400">{p.sort_order}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => openEdit(p)} className="text-xs text-blue-600 hover:underline">Edit</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>

      {modal !== null && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-7 w-full max-w-md shadow-xl max-h-[90vh] overflow-y-auto">
            <h2 className="font-semibold text-lg mb-5">{form.id ? 'Edit' : 'Tambah'} Harga</h2>
            <form onSubmit={handleSave} className="space-y-4">
              {error && <div className="bg-red-50 text-red-700 text-sm p-3 rounded-lg">{error}</div>}
              <F label="Kategori *">
                <select value={form.category} onChange={e => setForm((f: any) => ({ ...f, category: e.target.value }))}
                  className="w-full border rounded-lg px-3 py-2 text-sm" disabled={!!form.id}>
                  {CATS.map(c => <option key={c} value={c}>{CAT_LABEL[c]}</option>)}
                </select>
              </F>
              <F label="Jenis / Sub-type *">
                <input type="text" value={form.sub_type} onChange={e => setForm((f: any) => ({ ...f, sub_type: e.target.value }))}
                  className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="drop / tour / hourly / daily / destination" required />
              </F>
              <F label="Nama *">
                <input type="text" value={form.name} onChange={e => setForm((f: any) => ({ ...f, name: e.target.value }))}
                  className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="contoh: Bandara Ngurah Rai" required autoFocus />
              </F>
              <div className="grid grid-cols-2 gap-3">
                <F label="Harga (Rp) *">
                  <input type="number" min="0" value={form.price} onChange={e => setForm((f: any) => ({ ...f, price: e.target.value }))}
                    className="w-full border rounded-lg px-3 py-2 text-sm" required />
                </F>
                <F label="Biaya Pelabuhan (Rp)">
                  <input type="number" min="0" value={form.port_management_fee} onChange={e => setForm((f: any) => ({ ...f, port_management_fee: e.target.value }))}
                    className="w-full border rounded-lg px-3 py-2 text-sm" />
                </F>
              </div>
              {(form.category === 'sewa') && (
                <div className="grid grid-cols-2 gap-3">
                  <F label="Durasi"><input type="number" min="0" step="0.5" value={form.duration_value ?? ''} onChange={e => setForm((f: any) => ({ ...f, duration_value: e.target.value }))} className="w-full border rounded-lg px-3 py-2 text-sm" /></F>
                  <F label="Satuan"><select value={form.duration_unit ?? 'hour'} onChange={e => setForm((f: any) => ({ ...f, duration_unit: e.target.value }))} className="w-full border rounded-lg px-3 py-2 text-sm"><option value="hour">Jam</option><option value="day">Hari</option></select></F>
                </div>
              )}
              <F label="Keterangan">
                <input type="text" value={form.description ?? ''} onChange={e => setForm((f: any) => ({ ...f, description: e.target.value }))}
                  className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="opsional" />
              </F>
              <div className="flex gap-4 items-center">
                <div className="w-20">
                  <label className="text-xs font-medium text-gray-600 block mb-1">Urutan</label>
                  <input type="number" min="0" value={form.sort_order} onChange={e => setForm((f: any) => ({ ...f, sort_order: e.target.value }))} className="w-full border rounded-lg px-3 py-2 text-sm" />
                </div>
                <div className="flex items-center gap-2 mt-4">
                  <input type="checkbox" id="is_active" checked={form.is_active} onChange={e => setForm((f: any) => ({ ...f, is_active: e.target.checked }))} className="rounded" />
                  <label htmlFor="is_active" className="text-sm">Aktif</label>
                </div>
              </div>
              <div className="flex gap-2 pt-1">
                <button type="submit" disabled={saving} className="flex-1 bg-blue-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-blue-700 disabled:bg-gray-300">
                  {saving ? 'Menyimpan...' : form.id ? 'Simpan' : 'Tambah'}
                </button>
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
