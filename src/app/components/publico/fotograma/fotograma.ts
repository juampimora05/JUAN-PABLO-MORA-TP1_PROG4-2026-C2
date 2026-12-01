import { Component, input, output } from '@angular/core';
import IPelicula from '../../../interfaces/Pelicula';
import { ImagenRespaldo } from '../../../directivas/imagen-respaldo';

// Un cuadro del rollo de película. Al tocarlo, se "carga en el proyector".
@Component({
  imports: [ImagenRespaldo],
  selector: 'app-fotograma',
  styleUrl: './fotograma.scss',
  template: `
    <button
      type="button"
      class="fotograma"
      [class.en-proyector]="enProyector()"
      [attr.aria-pressed]="enProyector()"
      [attr.aria-label]="pelicula().titulo + (ranking() ? ', número ' + ranking() + ' en ventas' : '')"
      (click)="elegir.emit(pelicula())"
    >
      <img [src]="pelicula().imagen" alt="" loading="lazy" appImagenRespaldo>

      @if (ranking()) {
        <span class="sello">N.º {{ ranking() }}</span>
      }
      @if (enProyector()) {
        <span class="cargada">En el proyector</span>
      }

      <span class="titulo">{{ pelicula().titulo }}</span>
    </button>
  `,
})
export class Fotograma {
  pelicula = input.required<IPelicula>();
  ranking = input<number | null>(null); // 1, 2 o 3 si está en el top
  enProyector = input(false);

  elegir = output<IPelicula>();
}
