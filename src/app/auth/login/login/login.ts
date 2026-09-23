import { Component } from '@angular/core';

@Component({
  selector: 'app-login',
  templateUrl: './login.html',
  styleUrls: ['./login.scss']
})
export class LoginComponent {
  
  iniciarSesion(event: Event) {
    event.preventDefault(); // Evita que la página se recargue
    console.log('Validando credenciales para iniciar sesión...');
    // Más adelante acá conectaremos con Supabase
  }
}