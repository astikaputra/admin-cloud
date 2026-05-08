'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import CloudNav from '@/components/CloudNav';
import { cloudApi, fmtRp } from '@/lib/api';
import { isLoggedIn } from '@/lib/auth';

export default function DailyReportPage() {
  const router = useRouter();
  const [date, setDate]   = useState(new Date().toISOString().split('T')[0]);
  const [data, setData]   = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => { if (!isLoggedIn()) { router.replace('/login'); return; } }, [router]);

  async function load() {
    setLoading(true);
    try {
      const { data: d } = await cloudApi.get('/admin/shifts/summary/daily', { params: { date } });
      setData(d);
    } finally { setLoading(false); }
  }

  useEffect(() => { if (isLoggedIn()) load(); }, [date]); // eslint-disable-line

  const CAT_LABEL: Record<string, string> = { transup:'Trans-UP', pickup:'Pick-UP', ojek:'Ojek', sewa:'Sewa Motor' };

  return (
    <div className="min-h-screen bg-gray-50">
      <CloudNav />
      <main className="max-w-4xl mx-auto p-6">
        <div className="flex items-center gap-4 mb-6">
          <h1 className="text-2xl font-semibold flex-1">Laporan Harian</h1>
          <input type="date" value={date} onChange={e => setDate(e.target.value)}
            className="border rounded-lg px-3 py-2 text-sm" />
        </div>

        {loading && <div className="text-center py-12 text-gray-400">Memuat...</div>}

        {data && !loading && (
          <>
            {/* Summary cards */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              {[
                { label:'Total Shift',      value: data.total_shift },
                { label:'Total Trip',       value: data.total_trip },
                { label:'Total Pendapatan', value: fmtRp(data.total_pendapatan), highlight: true },
              ].map(s => (
                <div key={s.label} className={`p-5 rounded-xl border ${s.highlight ? 'bg-green-50 border-green-200' : 'bg-white'}`}>
                  <div className="text-xs text-gray-500 mb-1">{s.label}</div>
                  <div className={`text-2xl font-bold ${s.highlight ? 'text-green-800' : 'text-gray-800'}`}>{s.value}</div>
                </div>
              ))}
            </div>

            {/* Per loket */}
            {Object.keys(data.per_loket ?? {}).length > 0 && (
              <div className="bg-white border rounded-xl overflow-hidden">
                <div className="px-5 py-3 border-b font-semibold text-sm text-gray-700">Rincian per Loket</div>
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
                    <tr>
                      <th className="px-4 py-3 text-left">Counter</th>
                      <th className="px-4 py-3 text-right">Trip</th>
                      <th className="px-4 py-3 text-right">Pendapatan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {Object.entries(data.per_loket).map(([counter, info]: any) => (
                      <tr key={counter} className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-medium">{counter || '—'}</td>
                        <td className="px-4 py-3 text-right">{info.total_trip}</td>
                        <td className="px-4 py-3 text-right font-semibold">{fmtRp(info.total_pendapatan)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
