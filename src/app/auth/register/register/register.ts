import { Component, inject } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { Router } from '@angular/router';
import { Auth } from '../../../services/auth.service';
import IUsuario from '../../../interfaces/Usuario';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-register',
  templateUrl: './register.html',
  styleUrls: ['./register.scss']
})
export class RegisterComponent {

  authS = inject(Auth);

  constructor(private router: Router) {}

  formulario = new FormGroup({

    nombre: new FormControl('', Validators.required),

    apellido: new FormControl('', Validators.required),

    email: new FormControl('', [
      Validators.email,
      Validators.required
    ]),

    password: new FormControl('', Validators.required),

    cumpleanos: new FormControl('', Validators.required),

    vacaciones: new FormControl(0, [
      Validators.required,
      Validators.min(0)
    ]),

    tipo_sangre: new FormControl('', Validators.required),

    color_ojos: new FormControl('', Validators.required)

  });


  registrarUsuario() {

    if (this.formulario.valid) {

      this.authS.registrar(
        this.formulario.value as IUsuario
      );

    }

  }


  volver() {
    this.router.navigate(['/']);
  }

}