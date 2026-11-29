import type { Routes } from '@angular/router';
import { guestGuard, ownerGuard } from './modules/auth/guards/auth.guards';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'orders' },
  {
    path: 'login',
    title: 'Вход · RiskCarrier',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./modules/auth/pages/login/login').then((module) => module.LoginPage),
  },
  {
    path: 'orders',
    canActivateChild: [ownerGuard],
    loadComponent: () => import('./layout/owner-layout').then((module) => module.OwnerLayout),
    loadChildren: () =>
      import('./modules/shipments/shipments.routes').then((module) => module.shipmentsRoutes),
  },
  { path: '**', redirectTo: 'orders' },
];
