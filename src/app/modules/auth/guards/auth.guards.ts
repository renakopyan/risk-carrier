import { inject } from '@angular/core';
import { Router, type CanActivateChildFn, type CanActivateFn } from '@angular/router';
import { SessionService } from '../services/session.service';

export const ownerGuard: CanActivateChildFn = async (_route, state) => {
  const session = inject(SessionService);
  const router = inject(Router);
  let unavailable = false;
  const user = await session.restore().catch(() => {
    unavailable = true;
    return null;
  });
  return (
    !!user ||
    router.createUrlTree(['/login'], {
      queryParams: { next: state.url, unavailable: unavailable ? '1' : null },
    })
  );
};

export const guestGuard: CanActivateFn = async () => {
  const session = inject(SessionService);
  const router = inject(Router);
  return (await session.restore().catch(() => null)) ? router.parseUrl('/orders') : true;
};
