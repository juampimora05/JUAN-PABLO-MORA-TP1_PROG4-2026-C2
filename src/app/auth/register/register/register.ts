import { Component } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-register',
  templateUrl: './register.html',
  styleUrls: ['./register.scss']
})
export class RegisterComponent {

  constructor(private router: Router) {}

  registrarUsuario(event: Event) {
    event.preventDefault();
    console.log('Datos del usuario listos para enviar a la base de datos.');
  }

  volver() {
    this.router.navigate(['/']);
  }
}
