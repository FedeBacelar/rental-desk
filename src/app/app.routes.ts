import { Routes } from '@angular/router';

import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { permissionGuard } from './core/guards/permission.guard';
import { AccessDeniedPage } from './features/access-denied/access-denied-page';
import { LoginPage } from './features/auth/login-page/login-page';
import { CatalogsPage } from './features/catalogs/catalogs-page/catalogs-page';
import { CopiesPage } from './features/copies/copies-page/copies-page';
import { CustomersPage } from './features/customers/customers-page/customers-page';
import { DashboardPage } from './features/dashboard/dashboard-page/dashboard-page';
import { ErrorPage } from './features/error/error-page';
import { InventoryPage } from './features/inventory/inventory-page/inventory-page';
import { OverduePage } from './features/overdue/overdue-page/overdue-page';
import { NewRentalPage } from './features/rentals/new-rental-page/new-rental-page';
import { RentalsPage } from './features/rentals/rentals-page/rentals-page';
import { ReturnsPage } from './features/returns/returns-page/returns-page';
import { SettingsPage } from './features/settings/settings-page/settings-page';
import { UsersPage } from './features/users/users-page/users-page';
import { AppShell } from './layout/app-shell/app-shell';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'app/dashboard' },
  {
    path: 'login',
    component: LoginPage,
    canActivate: [guestGuard],
    data: {
      title: 'Login',
      description: 'Ingreso a RentalDesk',
      requiredPermissions: [],
      stage: 0,
      implemented: true,
      showInSidebar: false,
    },
  },
  {
    path: 'app',
    component: AppShell,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        component: DashboardPage,
        data: {
          title: 'Inicio',
          description: 'Accesos principales de la operación',
          requiredPermissions: [],
          stage: 0,
          implemented: true,
          showInSidebar: true,
        },
      },
      {
        path: 'customers',
        component: CustomersPage,
        canActivate: [permissionGuard],
        data: {
          title: 'Clientes',
          description: 'Consulta y registro de clientes',
          requiredPermissions: ['customers:read'],
          stage: 1,
          implemented: true,
          showInSidebar: true,
        },
      },
      {
        path: 'catalogs',
        component: CatalogsPage,
        canActivate: [permissionGuard],
        data: {
          title: 'Catálogos',
          description: 'Consulta de géneros y plataformas',
          requiredPermissions: ['catalogs:read'],
          stage: 1,
          implemented: true,
          showInSidebar: true,
        },
      },
      {
        path: 'inventory',
        component: InventoryPage,
        canActivate: [permissionGuard],
        data: {
          title: 'Inventario',
          description: 'Películas y videojuegos disponibles para cargar copias',
          requiredPermissions: ['inventory:read'],
          stage: 1,
          implemented: true,
          showInSidebar: true,
        },
      },
      {
        path: 'copies',
        component: CopiesPage,
        canActivate: [permissionGuard],
        data: {
          title: 'Copias',
          description: 'Control de stock físico alquilable',
          requiredPermissions: ['inventory:read'],
          stage: 1,
          implemented: true,
          showInSidebar: true,
        },
      },
      {
        path: 'rentals',
        component: RentalsPage,
        canActivate: [permissionGuard],
        data: {
          title: 'Rentas',
          description: 'Consulta del ciclo de alquileres activos e históricos',
          requiredPermissions: ['rentals:read'],
          stage: 1,
          implemented: true,
          showInSidebar: true,
        },
      },
      {
        path: 'rentals/new',
        component: NewRentalPage,
        canActivate: [permissionGuard],
        data: {
          title: 'Nueva renta',
          description: 'Registro de alquiler para cliente y copias disponibles',
          requiredPermissions: ['rentals:manage'],
          stage: 1,
          implemented: true,
          showInSidebar: true,
        },
      },
      {
        path: 'returns',
        component: ReturnsPage,
        canActivate: [permissionGuard],
        data: {
          title: 'Devoluciones',
          description: 'Recepción de copias alquiladas',
          requiredPermissions: ['rentals:manage'],
          stage: 1,
          implemented: true,
          showInSidebar: true,
        },
      },
      {
        path: 'overdue',
        component: OverduePage,
        canActivate: [permissionGuard],
        data: {
          title: 'Vencimientos',
          description: 'Seguimiento de rentas vencidas',
          requiredPermissions: ['rentals:read'],
          stage: 1,
          implemented: true,
          showInSidebar: true,
        },
      },
      {
        path: 'users',
        component: UsersPage,
        canActivate: [permissionGuard],
        data: {
          title: 'Usuarios',
          description: 'Administración de cuentas y accesos',
          requiredPermissions: ['users:manage'],
          stage: 1,
          implemented: true,
          showInSidebar: true,
        },
      },
      {
        path: 'settings',
        component: SettingsPage,
        data: {
          title: 'Configuración',
          description: 'Tema, usuario autenticado e integración base',
          requiredPermissions: [],
          stage: 0,
          implemented: true,
          showInSidebar: true,
        },
      },
      {
        path: 'access-denied',
        component: AccessDeniedPage,
        data: {
          title: 'Acceso denegado',
          description: 'La cuenta no tiene permisos para este recurso',
          requiredPermissions: [],
          stage: 0,
          implemented: true,
          showInSidebar: false,
        },
      },
      {
        path: 'error',
        component: ErrorPage,
        data: {
          title: 'Error',
          description: 'Ruta no disponible',
          requiredPermissions: [],
          stage: 0,
          implemented: true,
          showInSidebar: false,
        },
      },
    ],
  },
  { path: '**', redirectTo: 'app/error' },
];
