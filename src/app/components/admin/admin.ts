import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Auth } from '../../services/auth.service';

interface ISeccion {
  ruta: string;
  icono: string;
  titulo: string;
  descripcion: string;
  disponible: boolean;
}

@Component({
  imports: [],
  selector: 'app-admin',
  templateUrl: './admin.html',
  styleUrls: ['./admin.scss'],
})
export class AdminComponent {
  router = inject(Router);
  authS = inject(Auth);

  // "disponible: false" = la sección todavía no está hecha
  secciones: ISeccion[] = [
    { ruta: 'peliculas', icono: '🎬', titulo: 'Películas', descripcion: 'Gestionar películas y cartelera', disponible: true },
    { ruta: 'salas', icono: '🏛️', titulo: 'Salas', descripcion: 'Salas y distribución de butacas', disponible: true },
    { ruta: 'funciones', icono: '📽️', titulo: 'Funciones', descripcion: 'Horarios y asignación automática', disponible: false },
    { ruta: 'candybar', icono: '🍿', titulo: 'Candy Bar', descripcion: 'Productos, combos y categorías', disponible: false },
    { ruta: 'promociones', icono: '🎟️', titulo: 'Promociones', descripcion: 'Cupones y programa de puntos', disponible: false },
    { ruta: 'reportes', icono: '📊', titulo: 'Reportes', descripcion: 'Facturación, gráficos y log', disponible: false },
  ];

  navegarA(seccion: ISeccion) {
    if (!seccion.disponible) return;
    this.router.navigate(['/admin', seccion.ruta]);
  }

  irACartelera() {
    this.router.navigate(['/home']);
  }

  cerrarSesion() {
    this.authS.cerrarSesion();
  }
}
