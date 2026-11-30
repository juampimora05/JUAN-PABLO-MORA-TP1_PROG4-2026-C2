import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { Auth } from '../services/auth.service';
import { Mensajes } from '../services/mensajes.service';

// Deja pasar solo a los administradores
export const adminGuard: CanActivateFn = async () => {
  const authS = inject(Auth);
  const router = inject(Router);
  const mensajes = inject(Mensajes);

  const perfil = await authS.cargarPerfil();

  if (perfil?.rol === 'admin') {
    return true;
  }

  mensajes.error('No tenés permiso para entrar al panel de administración.');
  return router.createUrlTree(['/home']);
};

// Deja pasar a empleados (y al admin, que puede hacer todo)
export const empleadoGuard: CanActivateFn = async () => {
  const authS = inject(Auth);
  const router = inject(Router);
  const mensajes = inject(Mensajes);

  const perfil = await authS.cargarPerfil();

  if (perfil?.rol === 'empleado' || perfil?.rol === 'admin') {
    return true;
  }

  mensajes.error('Esta sección es solo para empleados.');
  return router.createUrlTree(['/home']);
};
