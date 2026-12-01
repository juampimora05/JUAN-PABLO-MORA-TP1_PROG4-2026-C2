import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Auth } from '../../../services/auth.service';
import { Icono } from '../../compartidos/icono/icono';

@Component({
  imports: [Icono],
  selector: 'app-home',
  styleUrl: './home.scss',
  templateUrl: './home.html',
})
export class Home {
  authS = inject(Auth);
  router = inject(Router);

  ngOnInit() {
    // Si hay sesión, traemos el perfil para saludar y saber el rol
    this.authS.cargarPerfil();
  }

  // La lógica real del buscador se hace en la fase 5
  buscarPorGenero(event: Event) {
    const busqueda = (event.target as HTMLInputElement).value;
    console.log('Filtrando películas por:', busqueda);
  }

  irALogin() {
    this.router.navigate(['/auth/login']);
  }

  irAlAdmin() {
    this.router.navigate(['/admin']);
  }

  cerrarSesion() {
    this.authS.cerrarSesion();
  }
}
