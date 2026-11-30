import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { MensajesComponent } from './components/compartidos/mensajes/mensajes';
import { DialogoConfirmacion } from './components/compartidos/dialogo-confirmacion/dialogo-confirmacion';

@Component({
  imports: [RouterOutlet, MensajesComponent, DialogoConfirmacion],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {}
