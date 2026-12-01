import { Component, computed, input, output, signal } from '@angular/core';
import { Icono } from '../icono/icono';

/*
  ESTRELLAS (reutilizable)
  Mostrar:  <app-estrellas [valor]="4.3" />
  Elegir:   <app-estrellas [valor]="puntaje()" [editable]="true" (cambio)="puntaje.set($event)" />
*/
@Component({
  imports: [Icono],
  selector: 'app-estrellas',
  template: `
    <div class="estrellas" [class.editable]="editable()" (mouseleave)="hover.set(0)">
      @for (n of [1, 2, 3, 4, 5]; track n) {
        @if (editable()) {
          <button type="button" [attr.aria-label]="n + ' estrellas'" (mouseenter)="hover.set(n)" (click)="cambio.emit(n)">
            <app-icono nombre="estrella" [tamano]="tamano()" [relleno]="n <= mostrado()" [class.llena]="n <= mostrado()" />
          </button>
        } @else {
          <app-icono nombre="estrella" [tamano]="tamano()" [relleno]="n <= mostrado()" [class.llena]="n <= mostrado()" />
        }
      }
    </div>
  `,
  styles: `
    .estrellas { display: inline-flex; gap: 2px; color: var(--borde-fuerte); }
    .llena { color: var(--dorado); }
    button { display: flex; padding: 2px; border: none; background: none; cursor: pointer; color: inherit; }
    button:hover { transform: scale(1.1); }
  `,
})
export class Estrellas {
  valor = input(0);
  editable = input(false);
  tamano = input(16);

  cambio = output<number>();

  hover = signal(0);

  // Al pasar el mouse se previsualiza; si no, se redondea el valor
  mostrado = computed(() => this.hover() || Math.round(this.valor()));
}
