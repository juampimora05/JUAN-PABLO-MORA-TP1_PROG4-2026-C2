import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { Auth } from '../services/auth.service';
import { Mensajes } from '../services/mensajes.service';
import { Permiso } from '../interfaces/Usuario';

// Panel de administración: alcanza con tener permiso para alguna sección
export const adminGuard: CanActivateFn = async () => {
  const authS = inject(Auth);
  const router = inject(Router);
  const mensajes = inject(Mensajes);

  await authS.cargarPerfil();

  if (authS.accesoAdmin()) {
    return true;
  }

  mensajes.error('No tenés permiso para entrar al panel de administración.');
  return router.createUrlTree(['/home']);
};

// Cada sección del admin: se usa en las rutas como canActivate: [permisoGuard('reportes')]
export function permisoGuard(permiso: Permiso): CanActivateFn {
  return async () => {
    const authS = inject(Auth);
    const router = inject(Router);
    const mensajes = inject(Mensajes);

    await authS.cargarPerfil();

    if (authS.tienePermiso(permiso)) {
      return true;
    }

    mensajes.error('Tu rol no tiene acceso a esa sección.');
    return router.createUrlTree(['/admin']);
  };
}

// Validador de entradas: permiso "validar"
export const empleadoGuard: CanActivateFn = async () => {
  const authS = inject(Auth);
  const router = inject(Router);
  const mensajes = inject(Mensajes);

  await authS.cargarPerfil();

  if (authS.tienePermiso('validar')) {
    return true;
  }

  mensajes.error('Esta sección es solo para empleados.');
  return router.createUrlTree(['/home']);
};
