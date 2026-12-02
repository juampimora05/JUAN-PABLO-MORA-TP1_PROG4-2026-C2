import { Directive, output } from '@angular/core';

/*
  DIRECTIVA PROPIA (clase 08)
  Permite mover el rollo de películas con las flechas del teclado.
  El elemento recibe el foco (tabindex) y avisa qué flecha se tocó.

  Uso: <div appNavegacionTeclado (moverse)="avanzar($event)">
*/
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
