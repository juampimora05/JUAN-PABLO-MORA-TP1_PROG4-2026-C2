import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';

import { Auth } from '../../../services/auth.service';
import { Busqueda } from '../../../services/busqueda.service';
import { Icono } from '../../compartidos/icono/icono';
import { Campana } from '../campana/campana';

// Barra superior de la parte pública (cartelera, detalle, compra...)
@Component({
  imports: [RouterOutlet, RouterLink, Icono, Campana],
  selector: 'app-publico-layout',
  styleUrl: './publico-layout.scss',
  templateUrl: './publico-layout.html',
})
export class PublicoLayout {
  authS = inject(Auth);
  busqueda = inject(Busqueda);
  router = inject(Router);

  ngOnInit() {
    // Si hay sesión, traemos el perfil (nombre, rol)
    this.authS.cargarPerfil();
  }

  buscar(evento: Event) {
    this.busqueda.texto.set((evento.target as HTMLInputElement).value);

    // Si escribe desde otra página, lo llevamos a la cartelera
    if (!this.router.url.startsWith('/home')) {
      this.router.navigate(['/home']);
    }
  }

  cerrarSesion() {
    this.authS.cerrarSesion();
  }
}
