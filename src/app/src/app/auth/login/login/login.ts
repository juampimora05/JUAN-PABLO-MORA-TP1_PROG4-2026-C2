import { Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormGroup, FormControl, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { Auth } from '../../../services/auth.service';
import IUsuario from '../../../interfaces/Usuario';
import { ErrorCampo } from '../../../components/compartidos/error-campo/error-campo';
import { Icono } from '../../../components/compartidos/icono/icono';

@Component({
  imports: [ReactiveFormsModule, RouterLink, ErrorCampo, Icono],
  selector: 'app-login',
  templateUrl: './login.html',
  styleUrls: ['./login.scss'],
})
export class LoginComponent {
  auth = inject(Auth);

  // Para deshabilitar el botón mientras se espera a Supabase
  cargando = signal(false);

  formulario = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required, Validators.minLength(6)]),
  });

  async accion() {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    this.cargando.set(true);
    await this.auth.loguear(this.formulario.value as IUsuario);
    this.cargando.set(false);
  }
}
