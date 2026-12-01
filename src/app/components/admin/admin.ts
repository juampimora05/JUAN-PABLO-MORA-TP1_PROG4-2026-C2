import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Auth } from '../../services/auth.service';
import { Icono } from '../compartidos/icono/icono';
import { SECCIONES_ADMIN } from './admin-secciones';

// Página de inicio del admin: tarjetas con cada sección
@Component({
  imports: [RouterLink, Icono],
  selector: 'app-admin',
  templateUrl: './admin.html',
  styleUrls: ['./admin.scss'],
})
export class AdminComponent {
  authS = inject(Auth);

  secciones = SECCIONES_ADMIN;
}
