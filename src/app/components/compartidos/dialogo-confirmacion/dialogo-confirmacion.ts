import { Component, inject } from '@angular/core';
import { Confirmacion } from '../../../services/confirmacion.service';
import { Icono } from '../icono/icono';

@Component({
  imports: [Icono],
  selector: 'app-dialogo-confirmacion',
  styleUrl: './dialogo-confirmacion.css',
  templateUrl: './dialogo-confirmacion.html',
})
export class DialogoConfirmacion {
  protected confirmacionS = inject(Confirmacion);
}
