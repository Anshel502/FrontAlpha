import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

export const authGuard: CanActivateFn = (route) => {
  const router = inject(Router);
  if (typeof window === 'undefined') {
    return true;
  }

  const token = localStorage.getItem('accessToken') || localStorage.getItem('token');
  const rawUser = localStorage.getItem('userData');

  if (!token || !rawUser) {
    router.navigate(['/login']);
    return false;
  }

  let user: any;
  try {
    user = JSON.parse(rawUser);
  } catch {
    router.navigate(['/login']);
    return false;
  }

  const rolesPermitidos = route.data?.['roles'] as number[] | undefined;
  const idTipoUsr = Number(user?.idTipoUsr ?? 3);

  if (rolesPermitidos && rolesPermitidos.length > 0 && !rolesPermitidos.includes(idTipoUsr)) {
    if (idTipoUsr === 1) router.navigate(['/admin']);
    else if (idTipoUsr === 2) router.navigate(['/usuario']);
    else router.navigate(['/']);
    return false;
  }

  return true;
};
