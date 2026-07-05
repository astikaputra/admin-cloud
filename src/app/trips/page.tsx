'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import CloudNav from '@/components/CloudNav';
import { cloudApi, fmtRp, fmtDt, downloadWithAuth } from '@/lib/api';
import { isLoggedIn } from '@/lib/auth';
import type { TripCloud, DriverTypeStat } from '@/lib/types';

const CAT_LABEL: Record<string, string> = { transup:'Trans-UP', pickup:'Pick-UP', ojek:'Ojek', sewa:'Sewa Motor' };

export default function TripsPage() {
  const router = useRouter();
  const [trips, setTrips]   = useState<TripCloud[]>([]);
  const [stats, setStats]   = useState<any>(null);
  const [total, setTotal]   = useState(0);
  const [page, setPage]     = useState(1);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState<'excel'|'pdf'|null>(null);
  const [filters, setFilters] = useState({ from: '', to: '', driver: '', category: '', date: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { ...filters, page };
      const [t, s] = await Promise.all([
        cloudApi.get('/admin/trips', { params }),
        cloudApi.get('/admin/trips/stats', { params }),
      ]);
      setTrips(t.data.data);
      setTotal(t.data.total);
      setStats(s.data);
    } finally { setLoading(false); }
  }, [filters, page]);

  useEffect(() => {
    if (!isLoggedIn()) { router.replace('/login'); return; }
    load();
  }, [router, load]);

  async function handleExport(type: 'excel'|'pdf') {
    setExporting(type);
    const params = new URLSearchParams({ ...filters });
    const ext = type === 'excel' ? 'xlsx' : 'pdf';
    try { await downloadWithAuth(`/admin/trips/export/${type}?${params}`, `trips.${ext}`); }
    catch { alert('Gagal mengunduh.'); } finally { setExporting(null); }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <CloudNav />
      <main className="max-w-6xl mx-auto p-6">
        <h1 className="text-2xl font-semibold mb-4">Laporan Trip</h1>

        {/* Filter */}
        <div className="bg-white border rounded-xl p-4 mb-4 flex gap-3 flex-wrap items-end">
          <div><label className="text-xs text-gray-500 block mb-1">Tanggal</label>
            <input type="date" value={filters.date} onChange={e => setFilters(f => ({ ...f, date: e.target.value, from: '', to: '' }))} className="border rounded-lg px-3 py-2 text-sm" /></div>
          <div><label className="text-xs text-gray-500 block mb-1">Dari</label>
            <input type="date" value={filters.from} onChange={e => setFilters(f => ({ ...f, from: e.target.value, date: '' }))} className="border rounded-lg px-3 py-2 text-sm" /></div>
          <div><label className="text-xs text-gray-500 block mb-1">Sampai</label>
            <input type="date" value={filters.to} onChange={e => setFilters(f => ({ ...f, to: e.target.value, date: '' }))} className="border rounded-lg px-3 py-2 text-sm" /></div>
          <div><label className="text-xs text-gray-500 block mb-1">Kategori</label>
            <select value={filters.category} onChange={e => setFilters(f => ({ ...f, category: e.target.value }))} className="border rounded-lg px-3 py-2 text-sm">
              <option value="">Semua</option>
              {Object.entries(CAT_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select></div>
          <button onClick={() => { setPage(1); load(); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm">Filter</button>
          <div className="ml-auto flex gap-2">
            <button onClick={() => handleExport('excel')} disabled={!!exporting} className="px-3 py-2 bg-green-600 text-white rounded-lg text-sm disabled:opacity-50">
              {exporting==='excel' ? '⏳' : '⬇'} Excel
            </button>
            <button onClick={() => handleExport('pdf')} disabled={!!exporting} className="px-3 py-2 bg-red-600 text-white rounded-lg text-sm disabled:opacity-50">
              {exporting==='pdf' ? '⏳' : '⬇'} PDF
            </button>
          </div>
        </div>

        {/* Stats */}
        {stats && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
              {[
                { label: 'Total Trip',       value: stats.total_trip,                      bg: 'bg-white' },
                { label: 'Selesai',          value: stats.completed,                       bg: 'bg-white' },
                { label: 'Total Pendapatan', value: fmtRp(stats.total_pendapatan),         bg: 'bg-green-50 border-green-200', bold: 'text-green-800' },
                { label: 'Net Income Driver',value: fmtRp(stats.total_net_income ?? 0),   bg: 'bg-blue-50 border-blue-200',  bold: 'text-blue-800' },
              ].map(s => (
                <div key={s.label} className={`p-4 rounded-xl border ${s.bg}`}>
                  <div className="text-xs text-gray-500">{s.label}</div>
                  <div className={`font-bold text-lg ${s.bold ?? 'text-gray-800'}`}>{s.value}</div>
                </div>
              ))}
            </div>
            {((stats.by_driver_type as DriverTypeStat[] | undefined) ?? []).filter((d: DriverTypeStat) => d.driver_type !== null).length > 0 && (
              <div className="bg-white border rounded-xl p-4 mb-4">
                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Per Tipe Driver</div>
                <div className="flex gap-6 flex-wrap">
                  {((stats.by_driver_type as DriverTypeStat[]) ?? []).filter((d: DriverTypeStat) => d.driver_type !== null).map((d: DriverTypeStat) => (
                    <div key={d.driver_type} className="min-w-[120px]">
                      <div className="text-xs text-gray-500 capitalize mb-1">{d.driver_type}</div>
                      <div className="text-3xl font-extrabold text-purple-700">{d.total_trip}</div>
                      <div className="text-xs text-gray-400">trip</div>
                      <div className="text-base font-bold text-blue-700 mt-1">{fmtRp(d.total_pendapatan ?? 0)}</div>
                      <div className="text-xs text-gray-400">pendapatan</div>
                      <div className="text-sm font-semibold text-green-700 mt-0.5">{fmtRp(d.total_net_income ?? 0)}</div>
                      <div className="text-xs text-gray-400">net driver</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* Table */}
        <div className="bg-white border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-3 text-left">Waktu</th>
                <th className="px-4 py-3 text-left">Tiket</th>
                <th className="px-4 py-3 text-left">Kategori</th>
                <th className="px-4 py-3 text-left">Driver</th>
                <th className="px-4 py-3 text-left">Tipe</th>
                <th className="px-4 py-3 text-left">Pelanggan</th>
                <th className="px-4 py-3 text-left">Destinasi</th>
                <th className="px-4 py-3 text-right">Harga</th>
                <th className="px-4 py-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {loading ? (
                <tr><td colSpan={9} className="px-4 py-8 text-center text-gray-400">Memuat...</td></tr>
              ) : trips.map(t => (
                <tr key={t.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-xs">{fmtDt(t.dispatched_at)}</td>
                  <td className="px-4 py-3 font-mono text-xs">{t.ticket_no ?? '—'}</td>
                  <td className="px-4 py-3 text-xs">{CAT_LABEL[t.category] ?? t.category}</td>
                  <td className="px-4 py-3 text-xs">{t.driver_name ?? '—'}</td>
                  <td className="px-4 py-3 text-xs capitalize text-gray-500">{t.driver_type ?? '—'}</td>
                  <td className="px-4 py-3 text-xs">{t.customer_name ?? '—'}</td>
                  <td className="px-4 py-3 text-xs text-gray-500">{t.price_list_name ?? '—'}</td>
                  <td className="px-4 py-3 text-right font-medium">{fmtRp(t.price)}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`text-xs px-1.5 py-0.5 rounded-full ${t.state === 'completed' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                      {t.state === 'completed' ? 'Selesai' : 'Aktif'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex justify-between items-center mt-3 text-sm text-gray-500">
          <span>Total: {total} trip</span>
          <div className="flex gap-2">
            <button onClick={() => setPage(p => Math.max(1, p-1))} disabled={page<=1} className="px-3 py-1.5 border rounded-lg disabled:opacity-30">← Prev</button>
            <button onClick={() => setPage(p => p+1)} disabled={trips.length < 50} className="px-3 py-1.5 border rounded-lg disabled:opacity-30">Next →</button>
          </div>
        </div>
      </main>
    </div>
  );
}
