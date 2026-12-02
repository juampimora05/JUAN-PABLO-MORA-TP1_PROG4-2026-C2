import { Routes } from "@angular/router";

const authRoutes: Routes = [
    {
        path: "login",
        loadComponent: () => import("./login/login/login").then((m) => m.LoginComponent)
    },
    {
        path: "registro",
        loadComponent: () => import("./register/register/register").then((m) => m.RegisterComponent)
    }
];

export default authRoutes;