'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import CloudNav from '@/components/CloudNav';
import { cloudApi, fmtRp, fmtDt } from '@/lib/api';
import { isLoggedIn } from '@/lib/auth';
import type { ShiftSettlementCloud } from '@/lib/types';

const STATUS_LABEL: Record<string, string> = { pending: 'Belum Dibayar', closed: 'Sudah Dibayar' };

export default function SettlementsPage() {
  const router = useRouter();
  const [settlements, setSettlements] = useState<ShiftSettlementCloud[]>([]);
  const [total, setTotal]     = useState(0);
  const [page, setPage]       = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ date: '', driver_code: '', counter: '', status: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await cloudApi.get('/admin/shift-settlements', {
        params: { ...filters, page },
      });
      setSettlements(data.data);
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
        <h1 className="text-2xl font-semibold mb-4">Settlement Driver</h1>

        {/* Filter */}
        <div className="bg-white border rounded-xl p-4 mb-4 flex gap-3 flex-wrap">
          <input type="date" value={filters.date} onChange={e => setFilters(f => ({ ...f, date: e.target.value }))}
            className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Kode driver" value={filters.driver_code}
            onChange={e => setFilters(f => ({ ...f, driver_code: e.target.value }))}
            className="border rounded-lg px-3 py-2 text-sm w-32" />
          <input placeholder="Counter" value={filters.counter}
            onChange={e => setFilters(f => ({ ...f, counter: e.target.value }))}
            className="border rounded-lg px-3 py-2 text-sm w-28" />
          <select value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}
            className="border rounded-lg px-3 py-2 text-sm">
            <option value="">Semua Status</option>
            <option value="pending">Belum Dibayar</option>
            <option value="closed">Sudah Dibayar</option>
          </select>
          <button onClick={() => { setPage(1); load(); }}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm">Filter</button>
        </div>

        {/* Table */}
        <div className="bg-white border rounded-xl overflow-hidden overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-3 text-left">Driver</th>
                <th className="px-4 py-3 text-left">Counter</th>
                <th className="px-4 py-3 text-right">Trip</th>
                <th className="px-4 py-3 text-right">Pendapatan</th>
                <th className="px-4 py-3 text-right">Net Earnings</th>
                <th className="px-4 py-3 text-left">Ditutup</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-center">Notifikasi</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {loading ? (
                <tr><td colSpan={9} className="px-4 py-8 text-center text-gray-400">Memuat...</td></tr>
              ) : settlements.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-8 text-center text-gray-400">Tidak ada data.</td></tr>
              ) : settlements.map(s => (
                <tr key={s.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">{s.driver_code ? `${s.driver_code} - ${s.driver_name ?? '—'}` : (s.driver_name ?? '—')}</td>
                  <td className="px-4 py-3">{s.counter_label ?? '—'}</td>
                  <td className="px-4 py-3 text-right">{s.total_trips}</td>
                  <td className="px-4 py-3 text-right font-medium">{fmtRp(s.total_revenue)}</td>
                  <td className="px-4 py-3 text-right font-semibold text-blue-700">{fmtRp(s.net_earnings)}</td>
                  <td className="px-4 py-3 text-xs">{fmtDt(s.closed_at)}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${s.status === 'closed' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {STATUS_LABEL[s.status] ?? s.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1 justify-center">
                      <span title={s.wa_error ?? 'WhatsApp'} className={`text-xs px-1.5 py-0.5 rounded ${s.wa_sent ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-400'}`}>WA</span>
                      <span title={s.telegram_error ?? 'Telegram'} className={`text-xs px-1.5 py-0.5 rounded ${s.telegram_sent ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-400'}`}>TG</span>
                      <span title={s.email_error ?? 'Email'} className={`text-xs px-1.5 py-0.5 rounded ${s.email_sent ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-400'}`}>Email</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/settlements/${s.id}`} className="text-xs text-blue-600 hover:underline">Detail</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex justify-between items-center mt-3 text-sm text-gray-500">
          <span>Total: {total} settlement</span>
          <div className="flex gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1}
              className="px-3 py-1.5 border rounded-lg disabled:opacity-30">← Prev</button>
            <button onClick={() => setPage(p => p + 1)} disabled={settlements.length < 20}
              className="px-3 py-1.5 border rounded-lg disabled:opacity-30">Next →</button>
          </div>
        </div>
      </main>
    </div>
  );
}
