import { Routes } from '@angular/router';
import { permisoGuard } from '../../guards/rol-guard';

/*
  Cada sección pide el permiso de su rol (los roles se configuran en /admin/roles).
  El adminGuard de app.routes.ts solo controla que pueda entrar a ALGUNA sección.
*/
const adminRoutes: Routes = [
  {
    // El layout (menú lateral + barra) envuelve a todas las páginas del admin
    path: '',
    loadComponent: () => import('./admin-layout/admin-layout').then((m) => m.AdminLayout),
    children: [
      {
        path: '',
        loadComponent: () => import('./admin').then((m) => m.AdminComponent),
      },
      {
        path: 'peliculas',
        loadComponent: () => import('./peliculas/peliculas').then((m) => m.Peliculas),
        canActivate: [permisoGuard('peliculas')],
      },
      {
        path: 'funciones',
        loadComponent: () => import('./funciones/funciones').then((m) => m.Funciones),
        canActivate: [permisoGuard('funciones')],
      },
      {
        path: 'candybar',
        loadComponent: () => import('./candybar/candybar').then((m) => m.Candybar),
        canActivate: [permisoGuard('candybar')],
      },
      {
        path: 'salas',
        loadComponent: () => import('./salas/salas').then((m) => m.Salas),
        canActivate: [permisoGuard('salas')],
      },
      {
        path: 'promociones',
        loadComponent: () => import('./promociones/promociones').then((m) => m.Promociones),
        canActivate: [permisoGuard('promociones')],
      },
      {
        path: 'reportes',
        loadComponent: () => import('./reportes/reportes').then((m) => m.Reportes),
        canActivate: [permisoGuard('reportes')],
      },
      {
        path: 'actividad',
        loadComponent: () => import('./actividad/actividad').then((m) => m.Actividad),
        canActivate: [permisoGuard('reportes')],
      },
      {
        path: 'propuestas',
        loadComponent: () => import('./propuestas/propuestas').then((m) => m.Propuestas),
        canActivate: [permisoGuard('propuestas')],
      },
      {
        path: 'roles',
        loadComponent: () => import('./roles/roles').then((m) => m.Roles),
        canActivate: [permisoGuard('roles')],
      },
    ],
  },
];

export default adminRoutes;
