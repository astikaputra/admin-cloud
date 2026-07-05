export interface Gateway {
  id: number; gateway_id: string; name: string;
  location: string | null; url: string | null;
  is_active: boolean; is_online: boolean;
  last_seen_at: string | null; last_push_at: string | null;
  metadata?: { version?: string; pending_sync?: number; last_sync_at?: string };
}

export interface PriceList {
  id: number; category: string; sub_type: string; name: string;
  price: number; port_management_fee: number;
  duration_value: string | null; duration_unit: 'hour'|'day'|null;
  description: string | null; is_active: boolean; sort_order: number;
}

export interface Driver {
  id: number; code: string; name: string; phone: string | null;
  category: string; status: 'active'|'suspended';
}

export interface LoketUser {
  id: number; name: string; username: string;
  counter_id: number | null; is_active: boolean;
}

export interface ShiftCloud {
  id: number; gateway_id: string; local_id: number;
  loket_username: string | null; counter_label: string | null;
  kas_awal: number; kas_akhir: number | null;
  total_pendapatan: number; total_trip: number;
  started_at: string; closed_at: string | null;
  catatan: string | null;
}

export interface TripCloud {
  id: number; gateway_id: string; local_id: number;
  counter_label: string | null; category: string;
  driver_code: string | null; driver_name: string | null; driver_type: string | null;
  customer_name: string | null; ticket_no: string | null;
  price_list_name: string | null; price: number;
  total_price: number; port_management_fee: number; net_driver_income: number;
  state: string; dispatched_at: string; completed_at: string | null;
}

export interface DriverTypeStat {
  driver_type: string | null;
  trip?: number;
  total_trip?: number;
  pendapatan?: number;
  total_pendapatan?: number;
  net_driver_income?: number;
  total_net_income?: number;
}

export const MENU_LABELS: Record<string, string> = {
  'dashboard': 'Dashboard',
  'price-lists': 'Master Harga',
  'drivers': 'Driver',
  'loket-users': 'User Loket',
  'shifts': 'Laporan Shift',
  'shift-settlements': 'Settlement Driver',
  'trips': 'Laporan Trip',
  'gateways': 'Gateway',
  'roles': 'Role',
  'admin-users': 'Admin User',
};

export interface Role {
  id: number; name: string; menus: string[];
  admin_users_count?: number;
}

export interface AdminUserCloud {
  id: number; name: string; username: string;
  role_id: number | null; role: Role | null;
  is_active: boolean;
}

export interface ShiftSettlementCloud {
  id: number; gateway_id: string; local_id: number;
  shift_local_id: number | null;
  driver_code: string | null; driver_name: string | null;
  counter_label: string | null;
  total_trips: number; total_revenue: number;
  port_management_fee: number; net_earnings: number;
  status: 'pending' | 'closed';
  closed_at: string | null; closed_by_role: string | null; closed_by_name: string | null;
  wa_sent: boolean; wa_error: string | null;
  telegram_sent: boolean; telegram_error: string | null;
  email_sent: boolean; email_error: string | null;
}
