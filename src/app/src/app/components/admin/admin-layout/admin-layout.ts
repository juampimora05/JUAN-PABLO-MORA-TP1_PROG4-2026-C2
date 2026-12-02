import { Component, computed, inject } from '@angular/core';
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

  // Solo las secciones que permite el rol del usuario
  secciones = computed(() => SECCIONES_ADMIN.filter((s) => this.authS.tienePermiso(s.permiso)));

  cerrarSesion() {
    this.authS.cerrarSesion();
  }
}
