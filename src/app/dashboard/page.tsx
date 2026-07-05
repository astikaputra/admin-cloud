'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import CloudNav from '@/components/CloudNav';
import { cloudApi, fmtRp } from '@/lib/api';
import { isLoggedIn } from '@/lib/auth';
import type { Gateway, DriverTypeStat } from '@/lib/types';

const CAT_COLOR: Record<string, string> = {
  transup: '#2563EB',
  pickup:  '#059669',
  ojek:    '#D97706',
  sewa:    '#7C3AED',
};

interface HourlyPoint { jam: string; trip: number; pendapatan: number; }
interface CategoryStat { label: string; category: string; trip: number; pendapatan: number; }
interface TodayData {
  date: string;
  total_trip: number;
  total_pendapatan: number;
  total_completed: number;
  open_shifts: number;
  closed_shifts: number;
  by_category: CategoryStat[];
  by_driver_type?: DriverTypeStat[];
  hourly: HourlyPoint[];
}

/* ── Bar chart SVG ───────────────────────────────────────────────── */
function HourlyChart({ data }: { data: HourlyPoint[] }) {
  const maxTrip = Math.max(...data.map(d => d.trip), 1);
  const width   = 760;
  const height  = 120;
  const barW    = Math.floor(width / 24) - 2;

  return (
    <svg viewBox={`0 0 ${width} ${height + 24}`} className="w-full">
      {data.map((d, i) => {
        const barH = Math.max(2, (d.trip / maxTrip) * height);
        const x    = i * (width / 24) + 1;
        const y    = height - barH;
        const isNow = parseInt(d.jam) === new Date().getHours();
        return (
          <g key={i}>
            <rect x={x} y={y} width={barW} height={barH}
              fill={isNow ? '#2563EB' : '#BFDBFE'} rx="2" />
            {d.trip > 0 && (
              <text x={x + barW / 2} y={y - 3} textAnchor="middle"
                fontSize="8" fill="#374151">{d.trip}</text>
            )}
            {i % 3 === 0 && (
              <text x={x + barW / 2} y={height + 16} textAnchor="middle"
                fontSize="9" fill="#9CA3AF">{d.jam}</text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/* ── Mini bar (untuk kategori) ───────────────────────────────────── */
function MiniBar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="w-full bg-gray-100 rounded-full h-1.5 mt-1">
      <div className="h-1.5 rounded-full transition-all duration-500"
        style={{ width: `${pct}%`, backgroundColor: color }} />
    </div>
  );
}

/* ── Last seen relative time ─────────────────────────────────────── */
function lastSeen(ts: string | null): string {
  if (!ts) return 'Belum pernah';
  const diff = Math.floor((Date.now() - new Date(ts).getTime()) / 1000);
  if (diff < 60)  return `${diff}d lalu`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m lalu`;
  return `${Math.floor(diff / 3600)}j lalu`;
}

/* ── Main page ───────────────────────────────────────────────────── */
export default function DashboardPage() {
  const router   = useRouter();
  const [today, setToday]       = useState<TodayData | null>(null);
  const [gateways, setGateways] = useState<Gateway[]>([]);
  const [loading, setLoading]   = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const load = useCallback(async () => {
    try {
      const [t, g] = await Promise.all([
        cloudApi.get('/admin/dashboard/today'),
        cloudApi.get('/admin/dashboard/gateways'),
      ]);
      setToday(t.data);
      setGateways(g.data);
      setLastRefresh(new Date());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isLoggedIn()) { router.replace('/login'); return; }
    load();
    intervalRef.current = setInterval(load, 30_000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [router, load]);

  const maxCatTrip = Math.max(...(today?.by_category ?? []).map(c => c.trip), 1);
  const byDriverType = (today?.by_driver_type ?? []).filter(d => d.driver_type !== null);

  return (
    <div className="min-h-screen bg-gray-50">
      <CloudNav />
      <main className="max-w-6xl mx-auto p-6 space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Dashboard Hari Ini</h1>
            <p className="text-sm text-gray-400 mt-0.5">
              {today?.date ?? '—'}
              {lastRefresh && (
                <span className="ml-3 text-xs">
                  Diperbarui {lastRefresh.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
              )}
            </p>
          </div>
          <button onClick={load}
            className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors">
            ↻ Refresh
          </button>
        </div>

        {loading && !today ? (
          <div className="py-20 text-center text-gray-400">Memuat dashboard...</div>
        ) : today && (
          <>
            {/* Stat cards */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              {[
                { label: 'Total Trip',       value: today.total_trip,        sub: `${today.total_completed} selesai`,       color: 'text-blue-700',  bg: 'bg-blue-50  border-blue-200' },
                { label: 'Total Pendapatan', value: fmtRp(today.total_pendapatan), sub: null,                              color: 'text-green-700', bg: 'bg-green-50 border-green-200' },
                { label: 'Shift Aktif',      value: today.open_shifts,       sub: 'sedang berjalan',                       color: 'text-orange-700',bg: 'bg-orange-50 border-orange-200' },
                { label: 'Shift Selesai',    value: today.closed_shifts,     sub: 'hari ini',                              color: 'text-gray-700',  bg: 'bg-white border-gray-200' },
                { label: 'Gateway Online',   value: gateways.filter(g => g.is_online).length + '/' + gateways.length,
                  sub: 'aktif', color: gateways.some(g => !g.is_online) ? 'text-red-700' : 'text-emerald-700',
                  bg: gateways.some(g => !g.is_online) ? 'bg-red-50 border-red-200' : 'bg-emerald-50 border-emerald-200' },
              ].map(s => (
                <div key={s.label} className={`rounded-xl border p-4 ${s.bg}`}>
                  <div className="text-xs text-gray-500 mb-1">{s.label}</div>
                  <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
                  {s.sub && <div className="text-xs text-gray-400 mt-0.5">{s.sub}</div>}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

              {/* Chart trip per jam */}
              <div className="md:col-span-2 bg-white border rounded-xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-semibold text-sm text-gray-700">Trip per Jam</h2>
                  <span className="text-xs text-gray-400">Jam saat ini = biru gelap</span>
                </div>
                {today.hourly.every(h => h.trip === 0) ? (
                  <div className="py-10 text-center text-gray-300 text-sm">Belum ada trip hari ini</div>
                ) : (
                  <HourlyChart data={today.hourly} />
                )}
              </div>

              {/* Breakdown per kategori */}
              <div className="bg-white border rounded-xl p-5">
                <h2 className="font-semibold text-sm text-gray-700 mb-4">Per Kategori</h2>
                {today.by_category.length === 0 ? (
                  <div className="py-10 text-center text-gray-300 text-sm">Belum ada data</div>
                ) : (
                  <div className="space-y-4">
                    {today.by_category.map(c => (
                      <div key={c.category}>
                        <div className="flex justify-between items-baseline text-sm">
                          <span className="font-medium" style={{ color: CAT_COLOR[c.category] ?? '#374151' }}>
                            {c.label}
                          </span>
                          <span className="text-gray-800 font-semibold">{c.trip} trip</span>
                        </div>
                        <MiniBar value={c.trip} max={maxCatTrip} color={CAT_COLOR[c.category] ?? '#6B7280'} />
                        <div className="text-xs text-gray-400 mt-0.5 text-right">{fmtRp(c.pendapatan)}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Breakdown per tipe driver */}
            {byDriverType.length > 0 && (
              <div className="bg-white border rounded-xl p-5">
                <h2 className="font-semibold text-sm text-gray-700 mb-4">Per Tipe Driver</h2>
                <div className="flex gap-6 flex-wrap">
                  {byDriverType.map(d => (
                    <div key={d.driver_type} className="min-w-[120px]">
                      <div className="text-xs text-gray-500 mb-1 capitalize">{d.driver_type}</div>
                      <div className="text-4xl font-extrabold text-purple-700">{d.trip}</div>
                      <div className="text-xs text-gray-400 mt-0.5">trip</div>
                      <div className="text-xl font-bold text-blue-700 mt-2">{fmtRp(d.pendapatan ?? 0)}</div>
                      <div className="text-xs text-gray-400 mt-0.5">pendapatan</div>
                      {(d.net_driver_income ?? 0) > 0 && (
                        <>
                          <div className="text-sm font-semibold text-green-700 mt-1">{fmtRp(d.net_driver_income ?? 0)}</div>
                          <div className="text-xs text-gray-400">net driver</div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Gateway status */}
            <div>
              <h2 className="text-sm font-semibold text-gray-600 uppercase tracking-wide mb-3">
                Status Gateway
              </h2>
              {gateways.length === 0 ? (
                <div className="bg-white border rounded-xl p-8 text-center text-gray-400 text-sm">
                  Belum ada gateway terdaftar.{' '}
                  <a href="/settings/gateways" className="text-blue-600 hover:underline">Tambah gateway →</a>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {gateways.map(gw => (
                    <div key={gw.id}
                      className={`bg-white border rounded-xl p-4 ${gw.is_online ? 'border-l-4 border-l-green-500' : 'border-l-4 border-l-gray-300'}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full flex-shrink-0 mt-1 ${gw.is_online ? 'bg-green-500 animate-pulse' : 'bg-gray-300'}`} />
                          <div>
                            <div className="font-semibold text-sm text-gray-800">{gw.name}</div>
                            <div className="text-xs text-gray-400">{gw.gateway_id}</div>
                            {gw.location && <div className="text-xs text-gray-400">{gw.location}</div>}
                          </div>
                        </div>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${gw.is_online ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                          {gw.is_online ? 'Online' : 'Offline'}
                        </span>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                        <div className="bg-gray-50 rounded-lg p-2">
                          <div className="text-gray-400">Heartbeat terakhir</div>
                          <div className="font-medium text-gray-700 mt-0.5">
                            {lastSeen(gw.last_seen_at)}
                          </div>
                        </div>
                        <div className="bg-gray-50 rounded-lg p-2">
                          <div className="text-gray-400">Pending sync</div>
                          <div className={`font-medium mt-0.5 ${(gw.metadata?.pending_sync ?? 0) > 0 ? 'text-orange-600' : 'text-gray-700'}`}>
                            {gw.metadata?.pending_sync ?? 0} item
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
