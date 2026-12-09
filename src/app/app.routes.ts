import { Routes } from '@angular/router';
import { adminGuard, superAdminGuard } from './core/guards/admin.guard';
import { authGuard, guestGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/auth-layout/auth-layout').then((m) => m.AuthLayout),
    children: [
      { path: '', redirectTo: 'login', pathMatch: 'full' },
      { path: 'login', loadComponent: () => import('./features/auth/login/login').then((m) => m.Login) },
      { path: 'register', loadComponent: () => import('./features/auth/register/register').then((m) => m.Register) }
    ]
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/shell/shell').then((m) => m.Shell),
    children: [
      { path: 'dashboard', loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard) },
      { path: 'documents', loadComponent: () => import('./features/documents/documents').then((m) => m.Documents) },
      {
        path: 'chat',
        loadComponent: () => import('./features/chat/chat').then((m) => m.Chat)
      },
      {
        path: 'team',
        canActivate: [adminGuard],
        loadComponent: () => import('./features/users/team').then((m) => m.Team)
      },
      {
        path: 'api-keys',
        canActivate: [adminGuard],
        loadComponent: () => import('./features/api-keys/api-keys').then((m) => m.ApiKeys)
      },
      {
        path: 'analytics',
        canActivate: [adminGuard],
        loadComponent: () => import('./features/analytics/analytics').then((m) => m.Analytics)
      },
      {
        path: 'settings',
        canActivate: [adminGuard],
        loadComponent: () => import('./features/tenant/tenant-settings').then((m) => m.TenantSettings)
      },
      {
        path: 'platform',
        canActivate: [superAdminGuard],
        loadComponent: () => import('./features/admin/platform-admin').then((m) => m.PlatformAdmin)
      },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
    ]
  },
  { path: '**', redirectTo: 'dashboard' }
];
