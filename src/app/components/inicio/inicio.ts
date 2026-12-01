import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Icono } from '../compartidos/icono/icono';

@Component({
  imports: [Icono],
  selector: 'app-inicio',
  styleUrl: './inicio.scss',
  templateUrl: './inicio.html',
})
export class Inicio {
  router = inject(Router);

  irALogin() {
    this.router.navigate(['/auth/login']);
  }

  irARegistro() {
    this.router.navigate(['/auth/registro']);
  }

  // El anónimo entra directo a la cartelera (puede comprar sin cuenta)
  entrarAnonimo() {
    this.router.navigate(['/home']);
  }
}
