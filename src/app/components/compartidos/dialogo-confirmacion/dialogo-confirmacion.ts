import { Component, inject } from '@angular/core';
import { Confirmacion } from '../../../services/confirmacion.service';

@Component({
  imports: [],
  selector: 'app-dialogo-confirmacion',
  styleUrl: './dialogo-confirmacion.css',
  templateUrl: './dialogo-confirmacion.html',
})
export class DialogoConfirmacion {
  protected confirmacionS = inject(Confirmacion);
}
