import { Component, inject } from '@angular/core';
import { Mensajes } from '../../../services/mensajes.service';

@Component({
  imports: [],
  selector: 'app-mensajes',
  styleUrl: './mensajes.css',
  templateUrl: './mensajes.html',
})
export class MensajesComponent {
  protected mensajesS = inject(Mensajes);
}
