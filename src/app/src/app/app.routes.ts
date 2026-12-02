import { Routes } from '@angular/router';
import { adminGuard, empleadoGuard } from './guards/rol-guard';
import { logueadoGuard } from './guards/logueado-guard';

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
    // Parte PÚBLICA (se puede comprar como anónimo): barra superior compartida
    path: '',
    loadComponent: () =>
      import('./components/publico/publico-layout/publico-layout').then((m) => m.PublicoLayout),
    children: [
      {
        path: 'home',
        loadComponent: () => import('./components/home/home/home').then((m) => m.Home),
      },
      {
        // El :id llega al componente como input() gracias a withComponentInputBinding
        path: 'pelicula/:id',
        loadComponent: () =>
          import('./components/publico/detalle-pelicula/detalle-pelicula').then((m) => m.DetallePelicula),
      },
      {
        // Compra: abierta a anónimos (consigna: "pueden comprar siendo anónimos")
        path: 'comprar/:id',
        loadComponent: () => import('./components/publico/compra/compra').then((m) => m.Compra),
      },
      {
        // Perfil del cliente: solo con sesión iniciada (rutas hijas por sección)
        path: 'perfil',
        loadChildren: () => import('./components/perfil/perfil.routes'),
        canActivate: [logueadoGuard],
      },
    ],
  },
  {
    // Panel de administración: solo rol admin
    path: 'admin',
    loadChildren: () => import('./components/admin/admin.routes'),
    canActivate: [adminGuard],
  },
  {
    // Validador de entradas y candy: empleados (y el admin)
    path: 'empleado',
    loadComponent: () => import('./components/empleado/validador/validador').then((m) => m.Validador),
    canActivate: [empleadoGuard],
  },
  {
    path: '**',
    redirectTo: '',
  },
];
