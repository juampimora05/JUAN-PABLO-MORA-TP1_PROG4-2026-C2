import { Routes } from '@angular/router';

/*
  /perfil            -> Mis entradas (próximas funciones, QR y PDF)
  /perfil/vistas     -> Películas que ya vi y mi calificación
  /perfil/espera     -> Listas de espera y mi posición
  /perfil/puntos     -> Puntos, recompensas e historial de canjes
  /perfil/credito    -> Saldo y movimientos de crédito
  /perfil/propuesta  -> Proponer una película
*/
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
