import type { Routes } from '@angular/router';

export const shipmentsRoutes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Мои грузы · RiskCarrier',
    loadComponent: () => import('./pages/orders/orders').then((module) => module.OrdersPage),
  },
  {
    path: 'new',
    title: 'Разместить груз · RiskCarrier',
    loadComponent: () =>
      import('./pages/order-create/order-create').then((module) => module.CreateOrderPage),
  },
  {
    path: ':id',
    title: 'Отклики · RiskCarrier',
    loadComponent: () =>
      import('./pages/order-details/order-details').then((module) => module.OrderDetailsPage),
  },
];
