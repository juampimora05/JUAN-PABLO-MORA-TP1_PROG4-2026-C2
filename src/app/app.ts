import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Router } from '@angular/router';

@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  /*title = 'cine-app';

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
  }*/
}
