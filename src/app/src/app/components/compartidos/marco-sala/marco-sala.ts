import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

// "Hall de entrada" con cortinas y pantalla de cine.
// Envuelve solo a inicio, login y registro (ver app.routes.ts).
@Component({
  imports: [RouterOutlet],
  selector: 'app-marco-sala',
  styleUrl: './marco-sala.scss',
  templateUrl: './marco-sala.html',
})
export class MarcoSala {}
