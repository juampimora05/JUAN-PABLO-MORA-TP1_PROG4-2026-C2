import { Component, computed, input } from '@angular/core';
import { ICONOS, NombreIcono } from './iconos';

// Uso: <app-icono nombre="editar" [tamano]="18" />
// Toma el color del texto que lo rodea (currentColor).
@Component({
  imports: [],
  selector: 'app-icono',
  template: `
    <svg
      [attr.width]="tamano()"
      [attr.height]="tamano()"
      viewBox="0 0 24 24"
      [attr.fill]="relleno() ? 'currentColor' : 'none'"
      stroke="currentColor"
      [attr.stroke-width]="grosor()"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      @for (d of trazos(); track $index) {
        <path [attr.d]="d" />
      }
    </svg>
  `,
  styles: `
    :host { display: inline-flex; flex-shrink: 0; }
  `,
})
export class Icono {
  nombre = input.required<NombreIcono>();
  tamano = input(18);
  grosor = input(2);
  relleno = input(false); // true = ícono pintado (ej: estrella llena)

  // computed: se recalcula solo cuando cambia "nombre"
  trazos = computed(() => ICONOS[this.nombre()]);
}
