import { Directive, output } from '@angular/core';

@Directive({
  selector: '[appNavegacionTeclado]',
  host: {
    tabindex: '0',
    '(keydown.arrowleft)': 'mover($event, -1)',
    '(keydown.arrowright)': 'mover($event, 1)',
  },
})
export class NavegacionTeclado {
  // -1 = anterior, 1 = siguiente
  moverse = output<number>();

  mover(evento: Event, direccion: number) {
    evento.preventDefault(); // que la flecha no mueva la página
    this.moverse.emit(direccion);
  }
}
