import { PermissionCode } from '../models/auth.models';

export interface NavItem {
  label: string;
  path: string;
  icon: string;
  requiredPermissions: PermissionCode[];
  implemented: boolean;
}

export const navItems: NavItem[] = [
  { label: 'Inicio', path: '/app/dashboard', icon: 'dashboard', requiredPermissions: [], implemented: true },
  { label: 'Rentas', path: '/app/rentals', icon: 'rentals', requiredPermissions: ['rentals:read'], implemented: true },
  { label: 'Nueva renta', path: '/app/rentals/new', icon: 'new-rental', requiredPermissions: ['rentals:manage'], implemented: true },
  { label: 'Devoluciones', path: '/app/returns', icon: 'returns', requiredPermissions: ['rentals:manage'], implemented: true },
  { label: 'Vencimientos', path: '/app/overdue', icon: 'overdue', requiredPermissions: ['rentals:read'], implemented: true },
  { label: 'Clientes', path: '/app/customers', icon: 'customers', requiredPermissions: ['customers:read'], implemented: true },
  { label: 'Catálogos', path: '/app/catalogs', icon: 'catalogs', requiredPermissions: ['catalogs:read'], implemented: true },
  { label: 'Inventario', path: '/app/inventory', icon: 'inventory', requiredPermissions: ['inventory:read'], implemented: true },
  { label: 'Copias', path: '/app/copies', icon: 'copies', requiredPermissions: ['inventory:read'], implemented: true },
  { label: 'Usuarios', path: '/app/users', icon: 'users', requiredPermissions: ['users:manage'], implemented: true },
  { label: 'Configuración', path: '/app/settings', icon: 'settings', requiredPermissions: [], implemented: true },
];
