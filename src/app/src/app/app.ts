import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { filter } from 'rxjs';

import { MensajesComponent } from './components/compartidos/mensajes/mensajes';
import { DialogoConfirmacion } from './components/compartidos/dialogo-confirmacion/dialogo-confirmacion';
import { Cargando } from './services/cargando.service';
import { Mensajes } from './services/mensajes.service';

@Component({
  imports: [RouterOutlet, MensajesComponent, DialogoConfirmacion],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  cargando = inject(Cargando);
  private swUpdate = inject(SwUpdate);
  private mensajes = inject(Mensajes);

  constructor() {
    // PWA: cuando se publica una versión nueva, el service worker la descarga
    // en segundo plano. Avisamos para que se recargue.
    if (this.swUpdate.isEnabled) {
      this.swUpdate.versionUpdates
        .pipe(filter((e): e is VersionReadyEvent => e.type === 'VERSION_READY'))
        .subscribe(() => this.mensajes.info('Hay una versión nueva de Gran Sala: recargá la página para verla.'));
    }
  }
}
