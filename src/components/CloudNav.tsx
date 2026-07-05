'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { clearToken } from '@/lib/auth';

const NAV = [
  { href: '/dashboard',        label: 'Dashboard'       },
  { href: '/price-lists',      label: 'Master Harga'    },
  { href: '/drivers',          label: 'Driver'          },
  { href: '/loket-users',      label: 'User Loket'      },
  { href: '/shifts',           label: 'Laporan Shift'   },
  { href: '/settlements',      label: 'Settlement Driver' },
  { href: '/trips',            label: 'Laporan Trip'    },
  { href: '/reports/daily',    label: 'Harian'          },
  { href: '/reports/monthly',  label: 'Bulanan'         },
  { href: '/settings/gateways','label': 'Gateway'       },
];

export default function CloudNav() {
  const pathname = usePathname();
  const router   = useRouter();

  return (
    <nav className="bg-blue-900 text-white px-6 py-3 flex items-center justify-between sticky top-0 z-10">
      <div className="flex items-center gap-1">
        <span className="font-semibold mr-4 text-blue-200">Queue Admin ☁</span>
        {NAV.map(n => (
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
      <button onClick={() => { clearToken(); router.push('/login'); }}
        className="text-sm text-blue-300 hover:text-white">
        Keluar →
      </button>
    </nav>
  );
}
