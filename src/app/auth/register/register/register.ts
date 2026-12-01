import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { Auth } from '../../../services/auth.service';
import IUsuario from '../../../interfaces/Usuario';
import { ErrorCampo } from '../../../components/compartidos/error-campo/error-campo';
import { Icono } from '../../../components/compartidos/icono/icono';
import { SelectorFecha } from '../../../components/compartidos/selector-fecha/selector-fecha';
import { edadEntre, fechaNoFutura, soloLetras } from '../../../validadores/validadores';

@Component({
  imports: [ReactiveFormsModule, RouterLink, ErrorCampo, Icono, SelectorFecha],
  selector: 'app-register',
  templateUrl: './register.html',
  styleUrls: ['./register.scss'],
})
export class RegisterComponent {
  authS = inject(Auth);
  router = inject(Router);

  cargando = signal(false);

  // Fecha de hoy 'YYYY-MM-DD': el calendario no deja elegir días futuros
  hoy = new Date().toLocaleDateString('sv-SE'); // formato sueco = 'YYYY-MM-DD' en hora local

  anioSugerido = new Date().getFullYear() - 25;

  tiposDeSangre = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

  formulario = new FormGroup({
    nombre: new FormControl('', [Validators.required, Validators.minLength(2), soloLetras()]),
    apellido: new FormControl('', [Validators.required, Validators.minLength(2), soloLetras()]),
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required, Validators.minLength(6)]),
    cumpleanos: new FormControl('', [Validators.required, fechaNoFutura(), edadEntre(0, 120)]),
    vacaciones: new FormControl(0, [Validators.required, Validators.min(0), Validators.max(365)]),
    tipo_sangre: new FormControl('', Validators.required),
    color_ojos: new FormControl('', [Validators.required, soloLetras()]),
  });

  async registrarUsuario() {
    if (this.formulario.invalid) {
      // Marca todos los campos para que aparezcan los mensajes de error
      this.formulario.markAllAsTouched();
      return;
    }

    this.cargando.set(true);
    await this.authS.registrar(this.formulario.value as IUsuario);
    this.cargando.set(false);
  }

  volver() {
    this.router.navigate(['/']);
  }
}
