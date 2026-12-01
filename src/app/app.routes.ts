import { Routes } from '@angular/router';
import { adminGuard } from './guards/rol-guard';

export const routes: Routes = [
  {
    // "Hall" con cortinas: envuelve a inicio, login y registro
    path: '',
    loadComponent: () =>
      import('./components/compartidos/marco-sala/marco-sala').then((m) => m.MarcoSala),
    children: [
      {
        path: '',
        loadComponent: () => import('./components/inicio/inicio').then((m) => m.Inicio),
        pathMatch: 'full',
      },
      {
        // /auth/login y /auth/registro
        path: 'auth',
        loadChildren: () => import('./auth/auth.routes'),
      },
    ],
  },
  {
    // Cartelera: PÚBLICA, porque se puede comprar como anónimo
    path: 'home',
    loadComponent: () => import('./components/home/home/home').then((m) => m.Home),
  },
  {
    // Panel de administración: solo rol admin
    path: 'admin',
    loadChildren: () => import('./components/admin/admin.routes'),
    canActivate: [adminGuard],
  },
  {
    path: '**',
    redirectTo: '',
  },
];
