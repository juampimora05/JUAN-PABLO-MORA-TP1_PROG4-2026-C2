import { Routes } from "@angular/router";

const adminRoutes: Routes = [
    {
        path: "",
        loadComponent: () => import("./admin").then((m) => m.AdminComponent)
    },
    {
        path: "peliculas",
        loadComponent: () => import("./peliculas/peliculas").then((m) => m.Peliculas)
    },
    {
        path: "funciones",
        loadComponent: () => import("./funciones/funciones").then((m) => m.Funciones)
    },
    {
        path: "salas",
        loadComponent: () => import("./salas/salas").then((m) => m.Salas)
    }
]

export default adminRoutes;