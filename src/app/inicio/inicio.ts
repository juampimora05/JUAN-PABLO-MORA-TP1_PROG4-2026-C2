import { Component } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  imports: [],
  selector: 'app-inicio',
  styleUrl: './inicio.scss',
  templateUrl: './inicio.html',
})
export class Inicio {
  title = 'cine-app';

  constructor(private router: Router) {}

  irALogin() {
    this.router.navigate(['/auth/login']);
  }

  irARegistro() {
    this.router.navigate(['/auth/registro']);
  }

  entrarAnonimo() {
    console.log('Ingresando al catálogo como Anónimo...');
    // A futuro acá harás un this.router.navigate(['/cartelera'])
  }
}
