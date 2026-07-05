'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import CloudNav from '@/components/CloudNav';
import { cloudApi, fmtRp, fmtDt } from '@/lib/api';
import { isLoggedIn } from '@/lib/auth';
import type { ShiftSettlementCloud } from '@/lib/types';

const STATUS_LABEL: Record<string, string> = { pending: 'Belum Dibayar', closed: 'Sudah Dibayar' };

function ChannelRow({ label, sent, error }: { label: string; sent: boolean; error: string | null }) {
  return (
    <div className="flex items-center justify-between text-sm border-b last:border-0 py-2">
      <span className="text-gray-500">{label}</span>
      <div className="text-right">
        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${sent ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
          {sent ? 'Terkirim' : 'Belum Terkirim'}
        </span>
        {error && <div className="text-xs text-red-600 mt-1 max-w-xs">{error}</div>}
      </div>
    </div>
  );
}

export default function SettlementDetailPage() {
  const { id }   = useParams();
  const router   = useRouter();
  const [s, setS]           = useState<ShiftSettlementCloud | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoggedIn()) { router.replace('/login'); return; }
    cloudApi.get(`/admin/shift-settlements/${id}`)
      .then(({ data }) => setS(data))
      .finally(() => setLoading(false));
  }, [id, router]);

  if (loading) return <div className="p-8 text-gray-400">Memuat...</div>;
  if (!s) return <div className="p-8 text-red-600">Settlement tidak ditemukan.</div>;

  return (
    <div className="min-h-screen bg-gray-50">
      <CloudNav />
      <main className="max-w-3xl mx-auto p-6">
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => router.back()} className="text-gray-400 hover:text-gray-600 text-sm">← Kembali</button>
          <div className="flex-1">
            <h1 className="text-2xl font-semibold">Settlement #{s.id}</h1>
            <p className="text-gray-500 text-sm">
              {s.driver_code ? `${s.driver_code} - ${s.driver_name ?? '—'}` : (s.driver_name ?? '—')} · {s.counter_label ?? '—'} · {s.gateway_id}
            </p>
          </div>
          <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${s.status === 'closed' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
            {STATUS_LABEL[s.status] ?? s.status}
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {[
            { label: 'Total Trip',       value: `${s.total_trips} trip` },
            { label: 'Total Pendapatan', value: fmtRp(s.total_revenue) },
            { label: 'Biaya Pelabuhan',  value: fmtRp(s.port_management_fee) },
            { label: 'Net Earnings',     value: fmtRp(s.net_earnings), highlight: true },
          ].map(c => (
            <div key={c.label} className={`p-4 rounded-xl border ${c.highlight ? 'bg-blue-50 border-blue-200' : 'bg-white'}`}>
              <div className="text-xs text-gray-500 mb-1">{c.label}</div>
              <div className={`font-bold text-sm ${c.highlight ? 'text-blue-800' : 'text-gray-800'}`}>{c.value}</div>
            </div>
          ))}
        </div>

        <div className="bg-white border rounded-xl p-5 mb-6">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Info Penutupan</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-gray-500">Ditutup Pada</span><span className="font-medium">{fmtDt(s.closed_at)}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Ditutup Oleh</span><span className="font-medium">{s.closed_by_name ?? '—'} {s.closed_by_role ? `(${s.closed_by_role})` : ''}</span></div>
          </div>
        </div>

        <div className="bg-white border rounded-xl p-5">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-2">Status Notifikasi</h2>
          <ChannelRow label="WhatsApp" sent={s.wa_sent} error={s.wa_error} />
          <ChannelRow label="Telegram" sent={s.telegram_sent} error={s.telegram_error} />
          <ChannelRow label="Email" sent={s.email_sent} error={s.email_error} />
        </div>
      </main>
    </div>
  );
}
