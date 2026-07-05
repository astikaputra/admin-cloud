'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { clearToken, canAccessMenu, getUser } from '@/lib/auth';

const NAV = [
  { href: '/dashboard',        label: 'Dashboard',        menu: 'dashboard' },
  { href: '/price-lists',      label: 'Master Harga',     menu: 'price-lists' },
  { href: '/drivers',          label: 'Driver',           menu: 'drivers' },
  { href: '/loket-users',      label: 'User Loket',       menu: 'loket-users' },
  { href: '/shifts',           label: 'Laporan Shift',    menu: 'shifts' },
  { href: '/settlements',      label: 'Settlement Driver', menu: 'shift-settlements' },
  { href: '/trips',            label: 'Laporan Trip',     menu: 'trips' },
  { href: '/reports/daily',    label: 'Harian',           menu: 'shifts' },
  { href: '/reports/monthly',  label: 'Bulanan',          menu: 'shifts' },
  { href: '/settings/gateways','label': 'Gateway',        menu: 'gateways' },
  { href: '/roles',            label: 'Role',             menu: 'roles' },
  { href: '/admin-users',      label: 'Admin User',       menu: 'admin-users' },
];

export default function CloudNav() {
  const pathname = usePathname();
  const router   = useRouter();
  const user     = getUser();
  const navItems = NAV.filter(n => canAccessMenu(n.menu));

  return (
    <nav className="bg-blue-900 text-white px-6 py-3 flex items-center justify-between sticky top-0 z-10">
      <div className="flex items-center gap-1 flex-wrap">
        <span className="font-semibold mr-4 text-blue-200">Queue Admin ☁</span>
        {navItems.map(n => (
          <Link key={n.href} href={n.href}
            className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
              pathname.startsWith(n.href)
                ? 'bg-blue-700 text-white font-medium'
                : 'text-blue-200 hover:bg-blue-800'
            }`}>
            {n.label}
          </Link>
        ))}
      </div>
      <div className="flex items-center gap-3">
        {user && (
          <span className="text-xs text-blue-300 hidden sm:block">
            {user.name} · {user.role ?? 'Super Admin'}
          </span>
        )}
        <button onClick={() => { clearToken(); router.push('/login'); }}
          className="text-sm text-blue-300 hover:text-white">
          Keluar →
        </button>
      </div>
    </nav>
  );
}
