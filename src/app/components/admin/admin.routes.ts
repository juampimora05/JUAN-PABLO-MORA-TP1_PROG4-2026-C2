import { Routes } from '@angular/router';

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
      },
      {
        path: 'funciones',
        loadComponent: () => import('./funciones/funciones').then((m) => m.Funciones),
      },
      {
        path: 'candybar',
        loadComponent: () => import('./candybar/candybar').then((m) => m.Candybar),
      },
      {
        path: 'salas',
        loadComponent: () => import('./salas/salas').then((m) => m.Salas),
      },
    ],
  },
];

export default adminRoutes;
