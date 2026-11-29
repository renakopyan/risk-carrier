import { inject } from '@angular/core';
import { Router, type CanActivateChildFn, type CanActivateFn } from '@angular/router';
import { SessionService } from '../services/session.service';

export const ownerGuard: CanActivateChildFn = (_route, state) =>
  inject(SessionService).user() ||
  inject(Router).createUrlTree(['/login'], { queryParams: { next: state.url } });

export const guestGuard: CanActivateFn = () =>
  !inject(SessionService).user() || inject(Router).parseUrl('/orders');
