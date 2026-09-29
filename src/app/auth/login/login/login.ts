import { Component, inject } from '@angular/core';
import { Auth } from '../../../services/auth.service';
import { ReactiveFormsModule, FormGroup, FormControl, Validators } from '@angular/forms';
import IUsuario from '../../../interfaces/Usuario';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-login',
  templateUrl: './login.html',
  styleUrls: ['./login.scss']
})
export class LoginComponent {
  auth = inject(Auth);

  formulario = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', Validators.required),
  });
  
  accion() {
    //event.preventDefault(); // Evita que la página se recargue
    if (this.formulario.valid) {
      this.auth.loguear(this.formulario.value as IUsuario)
      console.log('Validando credenciales para iniciar sesión...');
    }
    
    
    // Más adelante acá conectaremos con Supabase
  }
}