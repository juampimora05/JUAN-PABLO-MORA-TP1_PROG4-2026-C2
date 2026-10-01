import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Auth } from '../../services/auth.service';

@Component({
  selector: 'app-admin',
  templateUrl: './admin.html',
  styleUrls: ['./admin.scss']
})
export class AdminComponent {

  router = inject(Router);
  authS = inject(Auth);

  // Datos simulados del administrador en sesión
  adminUser = {
    nombre: 'Juan',
    apellido: 'Pérez',
    email: 'admin@cineflex.com'
  };


  navegarA(seccion: string) {
    this.router.navigate(['/admin', seccion]);
  }


  cerrarSesion() {
    this.authS.cerrarSesion();
  }

}
