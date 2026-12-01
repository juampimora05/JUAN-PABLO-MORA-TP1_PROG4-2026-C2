import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { Auth } from '../../../services/auth.service';
import { Icono } from '../../compartidos/icono/icono';
import { SECCIONES_ADMIN } from '../admin-secciones';

// Estructura fija del admin: menú lateral + barra superior.
// Las páginas (panel, películas, salas...) se cargan en el <router-outlet>.
@Component({
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icono],
  selector: 'app-admin-layout',
  styleUrl: './admin-layout.scss',
  templateUrl: './admin-layout.html',
})
export class AdminLayout {
  authS = inject(Auth);

  secciones = SECCIONES_ADMIN;

  cerrarSesion() {
    this.authS.cerrarSesion();
  }
}
