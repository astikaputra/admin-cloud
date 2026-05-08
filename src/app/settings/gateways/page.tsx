'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import CloudNav from '@/components/CloudNav';
import { cloudApi, fmtDt } from '@/lib/api';
import { isLoggedIn } from '@/lib/auth';
import type { Gateway } from '@/lib/types';

export default function GatewaysPage() {
  const router = useRouter();
  const [gateways, setGateways] = useState<Gateway[]>([]);
  const [pushing, setPushing]   = useState<number | null>(null);

  const load = useCallback(async () => {
    const { data } = await cloudApi.get('/admin/gateways');
    setGateways(data);
  }, []);

  useEffect(() => {
    if (!isLoggedIn()) { router.replace('/login'); return; }
    load();
  }, [router, load]);

  async function pushMasterData(gw: Gateway) {
    if (!confirm(`Push master data ke ${gw.name}?`)) return;
    setPushing(gw.id);
    try {
      await cloudApi.post(`/admin/gateways/${gw.id}/push-master-data`);
      alert('Master data berhasil dikirim ke gateway.');
    } catch (e: any) {
      alert('Gagal: ' + (e.response?.data?.error ?? e.message));
    } finally { setPushing(null); }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <CloudNav />
      <main className="max-w-4xl mx-auto p-6">
        <h1 className="text-2xl font-semibold mb-6">Manajemen Gateway</h1>
        <div className="space-y-3">
          {gateways.map(gw => (
            <div key={gw.id} className="bg-white border rounded-xl p-5 flex items-center gap-4">
              <span className={`w-3 h-3 rounded-full flex-shrink-0 ${gw.is_online ? 'bg-green-500' : 'bg-gray-300'}`} />
              <div className="flex-1">
                <div className="font-semibold">{gw.name}</div>
                <div className="text-xs text-gray-400">{gw.gateway_id} · {gw.location}</div>
                <div className="text-xs text-gray-400 mt-0.5">
                  Terakhir terlihat: {fmtDt(gw.last_seen_at)} · Push terakhir: {fmtDt(gw.last_push_at)}
                </div>
                {(gw.metadata?.pending_sync ?? 0) > 0 && (
                  <div className="text-xs text-orange-600 mt-0.5">
                    ⚠ {gw.metadata!.pending_sync} data belum tersinkron
                  </div>
                )}
              </div>
              <button onClick={() => pushMasterData(gw)} disabled={pushing === gw.id || !gw.is_active}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:bg-gray-300">
                {pushing === gw.id ? 'Mengirim...' : 'Push Master Data'}
              </button>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
