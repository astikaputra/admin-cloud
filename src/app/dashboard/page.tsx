'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import CloudNav from '@/components/CloudNav';
import { cloudApi, fmtRp } from '@/lib/api';
import { isLoggedIn } from '@/lib/auth';
import type { Gateway } from '@/lib/types';

export default function DashboardPage() {
  const router = useRouter();
  const [today, setToday]       = useState<any>(null);
  const [gateways, setGateways] = useState<Gateway[]>([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    if (!isLoggedIn()) { router.replace('/login'); return; }
    Promise.all([
      cloudApi.get('/admin/dashboard/today'),
      cloudApi.get('/admin/dashboard/gateways'),
    ]).then(([t, g]) => {
      setToday(t.data);
      setGateways(g.data);
    }).finally(() => setLoading(false));
  }, [router]);

  if (loading) return <div className="p-8 text-gray-400">Memuat dashboard...</div>;

  return (
    <div className="min-h-screen bg-gray-50">
      <CloudNav />
      <main className="max-w-6xl mx-auto p-6">
        <h1 className="text-2xl font-semibold mb-6">Dashboard Hari Ini</h1>

        {/* Statistik hari ini */}
        {today && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {[
              { label: 'Total Trip',      value: today.total_trip,        unit: 'trip' },
              { label: 'Total Pendapatan',value: fmtRp(today.total_pendapatan), unit: null },
              { label: 'Shift Aktif',     value: today.open_shifts,       unit: 'shift' },
              { label: 'Shift Selesai',   value: today.closed_shifts,     unit: 'shift' },
            ].map(s => (
              <div key={s.label} className="bg-white border rounded-xl p-5">
                <div className="text-xs text-gray-500 mb-1">{s.label}</div>
                <div className="text-2xl font-bold text-gray-800">{s.value}</div>
                {s.unit && <div className="text-xs text-gray-400">{s.unit}</div>}
              </div>
            ))}
          </div>
        )}

        {/* Status Gateway */}
        <h2 className="text-sm font-semibold text-gray-600 uppercase tracking-wide mb-3">Status Gateway</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {gateways.map(gw => (
            <div key={gw.id} className="bg-white border rounded-xl p-4 flex items-center gap-3">
              <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${gw.is_online ? 'bg-green-500' : 'bg-gray-300'}`} />
              <div className="flex-1">
                <div className="font-medium text-sm">{gw.name}</div>
                <div className="text-xs text-gray-400">{gw.gateway_id} · {gw.location ?? '—'}</div>
              </div>
              <div className="text-right text-xs text-gray-400">
                <div>{gw.is_online ? '● Online' : '○ Offline'}</div>
                {gw.metadata?.pending_sync !== undefined && (
                  <div className={gw.metadata.pending_sync > 0 ? 'text-orange-500' : ''}>
                    {gw.metadata.pending_sync} pending
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
