'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import CloudNav from '@/components/CloudNav';
import { cloudApi, fmtRp, fmtDt, downloadWithAuth } from '@/lib/api';
import { isLoggedIn } from '@/lib/auth';
import type { ShiftCloud } from '@/lib/types';

export default function ShiftsPage() {
  const router = useRouter();
  const [shifts, setShifts]     = useState<ShiftCloud[]>([]);
  const [total, setTotal]       = useState(0);
  const [page, setPage]         = useState(1);
  const [loading, setLoading]   = useState(true);
  const [filters, setFilters]   = useState({ date: '', loket_user: '', counter: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await cloudApi.get('/admin/shifts', {
        params: { ...filters, page },
      });
      setShifts(data.data);
      setTotal(data.total);
    } finally { setLoading(false); }
  }, [filters, page]);

  useEffect(() => {
    if (!isLoggedIn()) { router.replace('/login'); return; }
    load();
  }, [router, load]);

  return (
    <div className="min-h-screen bg-gray-50">
      <CloudNav />
      <main className="max-w-6xl mx-auto p-6">
        <h1 className="text-2xl font-semibold mb-4">Laporan Shift</h1>

        {/* Filter */}
        <div className="bg-white border rounded-xl p-4 mb-4 flex gap-3 flex-wrap">
          <input type="date" value={filters.date} onChange={e => setFilters(f => ({ ...f, date: e.target.value }))}
            className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Loket user" value={filters.loket_user}
            onChange={e => setFilters(f => ({ ...f, loket_user: e.target.value }))}
            className="border rounded-lg px-3 py-2 text-sm w-36" />
          <input placeholder="Counter" value={filters.counter}
            onChange={e => setFilters(f => ({ ...f, counter: e.target.value }))}
            className="border rounded-lg px-3 py-2 text-sm w-28" />
          <button onClick={() => { setPage(1); load(); }}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm">Filter</button>
        </div>

        {/* Table */}
        <div className="bg-white border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-3 text-left">Operator</th>
                <th className="px-4 py-3 text-left">Counter</th>
                <th className="px-4 py-3 text-left">Mulai</th>
                <th className="px-4 py-3 text-left">Tutup</th>
                <th className="px-4 py-3 text-right">Trip</th>
                <th className="px-4 py-3 text-right">Pendapatan</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {loading ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">Memuat...</td></tr>
              ) : shifts.map(s => (
                <tr key={s.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">{s.loket_username ?? '—'}</td>
                  <td className="px-4 py-3">{s.counter_label ?? '—'}</td>
                  <td className="px-4 py-3 text-xs">{fmtDt(s.started_at)}</td>
                  <td className="px-4 py-3 text-xs">{fmtDt(s.closed_at)}</td>
                  <td className="px-4 py-3 text-right">{s.total_trip}</td>
                  <td className="px-4 py-3 text-right font-medium">{fmtRp(s.total_pendapatan)}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${s.closed_at ? 'bg-gray-100 text-gray-600' : 'bg-green-100 text-green-700'}`}>
                      {s.closed_at ? 'Selesai' : 'Berjalan'}
                    </span>
                  </td>
                  <td className="px-4 py-3 flex gap-2 justify-end">
                    <Link href={`/shifts/${s.id}`} className="text-xs text-blue-600 hover:underline">Detail</Link>
                    <button onClick={() => downloadWithAuth(`/admin/shifts/${s.id}/export/excel`, `shift_${s.id}.xlsx`)}
                      className="text-xs text-green-600 hover:underline">Excel</button>
                    <button onClick={() => downloadWithAuth(`/admin/shifts/${s.id}/export/pdf`, `shift_${s.id}.pdf`)}
                      className="text-xs text-red-600 hover:underline">PDF</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex justify-between items-center mt-3 text-sm text-gray-500">
          <span>Total: {total} shift</span>
          <div className="flex gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1}
              className="px-3 py-1.5 border rounded-lg disabled:opacity-30">← Prev</button>
            <button onClick={() => setPage(p => p + 1)} disabled={shifts.length < 20}
              className="px-3 py-1.5 border rounded-lg disabled:opacity-30">Next →</button>
          </div>
        </div>
      </main>
    </div>
  );
}
