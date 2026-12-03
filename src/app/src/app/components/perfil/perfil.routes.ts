import { Routes } from '@angular/router';

const perfilRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./perfil-layout/perfil-layout').then((m) => m.PerfilLayout),
    children: [
      {
        path: '',
        loadComponent: () => import('./mis-entradas/mis-entradas').then((m) => m.MisEntradas),
      },
      {
        path: 'vistas',
        loadComponent: () => import('./ya-vistas/ya-vistas').then((m) => m.YaVistas),
      },
      {
        path: 'espera',
        loadComponent: () => import('./mis-esperas/mis-esperas').then((m) => m.MisEsperas),
      },
      {
        path: 'puntos',
        loadComponent: () => import('./mis-puntos/mis-puntos').then((m) => m.MisPuntos),
      },
      {
        path: 'credito',
        loadComponent: () => import('./mi-credito/mi-credito').then((m) => m.MiCredito),
      },
      {
        path: 'propuesta',
        loadComponent: () => import('./mi-propuesta/mi-propuesta').then((m) => m.MiPropuesta),
      },
    ],
  },
];

export default perfilRoutes;
