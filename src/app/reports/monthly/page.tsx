'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import CloudNav from '@/components/CloudNav';
import { cloudApi, fmtRp } from '@/lib/api';
import { isLoggedIn } from '@/lib/auth';

const MONTHS = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];

export default function MonthlyReportPage() {
  const router  = useRouter();
  const now     = new Date();
  const [year, setYear]   = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [data, setData]   = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => { if (!isLoggedIn()) { router.replace('/login'); return; } }, [router]);

  async function load() {
    setLoading(true);
    try {
      const { data: d } = await cloudApi.get('/admin/shifts/summary/monthly', { params: { year, month } });
      setData(d);
    } finally { setLoading(false); }
  }

  useEffect(() => { if (isLoggedIn()) load(); }, [year, month]); // eslint-disable-line

  return (
    <div className="min-h-screen bg-gray-50">
      <CloudNav />
      <main className="max-w-4xl mx-auto p-6">
        <div className="flex items-center gap-4 mb-6">
          <h1 className="text-2xl font-semibold flex-1">Laporan Bulanan</h1>
          <select value={month} onChange={e => setMonth(Number(e.target.value))}
            className="border rounded-lg px-3 py-2 text-sm">
            {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
          </select>
          <select value={year} onChange={e => setYear(Number(e.target.value))}
            className="border rounded-lg px-3 py-2 text-sm">
            {[2025, 2026, 2027].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>

        {loading && <div className="text-center py-12 text-gray-400">Memuat...</div>}

        {data && !loading && (
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'Total Shift',      value: data.total_shift },
              { label: 'Total Trip',       value: data.total_trip },
              { label: 'Total Pendapatan', value: fmtRp(data.total_pendapatan), highlight: true },
            ].map(s => (
              <div key={s.label} className={`p-6 rounded-xl border ${s.highlight ? 'bg-green-50 border-green-200' : 'bg-white'}`}>
                <div className="text-xs text-gray-500 mb-1">{s.label}</div>
                <div className={`text-3xl font-bold ${s.highlight ? 'text-green-800' : 'text-gray-800'}`}>{s.value}</div>
                <div className="text-xs text-gray-400 mt-1">{MONTHS[data.month - 1]} {data.year}</div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
