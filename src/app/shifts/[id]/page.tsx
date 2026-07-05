'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import CloudNav from '@/components/CloudNav';
import { cloudApi, fmtRp, fmtDt, downloadWithAuth } from '@/lib/api';
import { isLoggedIn } from '@/lib/auth';

const CAT_LABEL: Record<string, string> = { transup:'Trans-UP', pickup:'Pick-UP', ojek:'Ojek', sewa:'Sewa Motor' };

export default function ShiftDetailPage() {
  const { id }  = useParams();
  const router  = useRouter();
  const [report, setReport]       = useState<any>(null);
  const [loading, setLoading]     = useState(true);
  const [exporting, setExporting] = useState<'excel'|'pdf'|null>(null);

  useEffect(() => {
    if (!isLoggedIn()) { router.replace('/login'); return; }
    cloudApi.get(`/admin/shifts/${id}`)
      .then(({ data }) => setReport(data))
      .finally(() => setLoading(false));
  }, [id, router]);

  async function handleExport(type: 'excel'|'pdf') {
    setExporting(type);
    const ext = type === 'excel' ? 'xlsx' : 'pdf';
    try { await downloadWithAuth(`/admin/shifts/${id}/export/${type}`, `shift_${id}.${ext}`); }
    catch { alert('Gagal mengunduh.'); } finally { setExporting(null); }
  }

  if (loading) return <div className="p-8 text-gray-400">Memuat...</div>;
  if (!report) return <div className="p-8 text-red-600">Laporan tidak ditemukan.</div>;

  const kasAwal       = Number(report.kas_awal) || 0;
  const kasAkhir      = report.kas_akhir ? Number(report.kas_akhir) : null;
  const totalPend     = Number(report.total_pendapatan) || 0;
  const totalCash     = Number(report.total_cash ?? report.total_pendapatan) || 0;
  const totalQris     = Number(report.total_qris) || 0;
  const seharusnya    = kasAwal + totalCash;
  const selisih       = kasAkhir !== null ? kasAkhir - seharusnya : null;

  return (
    <div className="min-h-screen bg-gray-50">
      <CloudNav />
      <main className="max-w-4xl mx-auto p-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => router.back()} className="text-gray-400 hover:text-gray-600 text-sm">← Kembali</button>
          <div className="flex-1">
            <h1 className="text-2xl font-semibold">Laporan Shift #{report.id}</h1>
            <p className="text-gray-500 text-sm">{report.loket_username} · {report.counter_label} · {report.gateway_id}</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => handleExport('excel')} disabled={!!exporting}
              className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-medium hover:bg-green-700 disabled:bg-gray-300">
              {exporting==='excel' ? '⏳' : '⬇'} Excel
            </button>
            <button onClick={() => handleExport('pdf')} disabled={!!exporting}
              className="px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs font-medium hover:bg-red-700 disabled:bg-gray-300">
              {exporting==='pdf' ? '⏳' : '⬇'} PDF
            </button>
          </div>
          <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${report.closed_at ? 'bg-gray-100 text-gray-600' : 'bg-green-100 text-green-700'}`}>
            {report.closed_at ? 'Selesai' : 'Berjalan'}
          </span>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {[
            { label:'Mulai Shift',     value: fmtDt(report.started_at) },
            { label:'Selesai Shift',   value: fmtDt(report.closed_at)  },
            { label:'Total Trip',      value: report.total_trip + ' trip' },
            { label:'Total Pendapatan',value: fmtRp(totalPend), highlight: true },
          ].map(s => (
            <div key={s.label} className={`p-4 rounded-xl border ${s.highlight ? 'bg-green-50 border-green-200' : 'bg-white'}`}>
              <div className="text-xs text-gray-500 mb-1">{s.label}</div>
              <div className={`font-bold text-sm ${s.highlight ? 'text-green-800' : 'text-gray-800'}`}>{s.value}</div>
            </div>
          ))}
        </div>

        {/* Rekap kas */}
        <div className="bg-white border rounded-xl p-5 mb-6">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Rekap Kas</h2>
          <div className="space-y-2 text-sm">
            {[['Kas Awal', fmtRp(kasAwal)], ['+ Total Pendapatan (Cash + QRIS)', fmtRp(totalPend)], ['Seharusnya di Kas (Cash)', fmtRp(seharusnya)]].map(([l, v]) => (
              <div key={l} className="flex justify-between"><span className="text-gray-500">{l}</span><span className="font-medium">{v}</span></div>
            ))}
            {totalQris > 0 && (
              <div className="flex justify-between"><span className="text-gray-500">Pembayaran QRIS (non-kas)</span><span className="font-medium text-purple-700">{fmtRp(totalQris)}</span></div>
            )}
            {kasAkhir !== null && <>
              <div className="flex justify-between border-t pt-2"><span className="text-gray-500">Kas Akhir (aktual)</span><span className="font-medium">{fmtRp(kasAkhir)}</span></div>
              <div className={`flex justify-between font-semibold ${selisih === 0 ? 'text-green-700' : selisih! > 0 ? 'text-blue-700' : 'text-red-700'}`}>
                <span>Selisih</span><span>{selisih! >= 0 ? '+' : ''}{fmtRp(selisih!)}</span>
              </div>
            </>}
            {report.catatan && <div className="bg-yellow-50 border border-yellow-200 rounded p-2 text-xs text-yellow-800 mt-2">Catatan: {report.catatan}</div>}
          </div>
        </div>

        {/* Trip list */}
        <div className="bg-white border rounded-xl p-5">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Daftar Trip ({report.trips?.length ?? 0})</h2>
          <div className="space-y-2">
            {(report.trips ?? []).map((t: any, i: number) => (
              <div key={t.id} className="flex items-center gap-3 text-sm border-b last:border-0 pb-2 last:pb-0">
                <span className="text-gray-400 w-6 text-right">{i+1}.</span>
                <span className="font-mono text-xs text-gray-500 w-14">{t.ticket_no ?? '—'}</span>
                <span className="text-xs text-gray-600 flex-1">{t.customer_name ?? '—'}</span>
                <span className="text-xs text-gray-500">{t.driver_name ?? '—'}</span>
                <span className="font-semibold text-gray-800">{fmtRp(t.price)}</span>
                <span className={`text-xs px-1.5 py-0.5 rounded-full ${t.payment_method === 'qris' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-600'}`}>
                  {t.payment_method === 'qris' ? 'QRIS' : 'Cash'}
                </span>
                <span className={`text-xs px-1.5 py-0.5 rounded-full ${t.state === 'completed' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                  {t.state === 'completed' ? 'Selesai' : 'Aktif'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
