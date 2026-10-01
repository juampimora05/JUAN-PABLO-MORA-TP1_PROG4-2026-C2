import { Routes } from '@angular/router';
import { logueadoGuard } from './guards/logueado-guard';

export const routes: Routes = [
    {
        // Al entrar a la web, carga los 3 botones
        path: "",
        loadComponent: () => import('./components/inicio/inicio').then(m => m.Inicio),
        pathMatch: "full"
    },
    {
        // Al entrar a /auth/... carga el login o el registro
        path: "auth",
        loadChildren: () => import("./auth/auth.routes")
    },
    {
        // Dejamos lista la ruta para tu futura cartelera
        path: "home",
        loadComponent: () => import('./components/home/home/home').then(m => m.Home),
        canActivate: [logueadoGuard],
    },
    {
        path: "admin",
        loadChildren: () => import("./components/admin/admin.routes"),
        canActivate: [logueadoGuard],
    },
    {
        path: "**",
        redirectTo: ""
    }
];