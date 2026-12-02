import { Component, computed, input } from '@angular/core';

export interface IBarra {
  etiqueta: string;
  valor: number;
  // Parte destacada de la barra (ej: unidades vendidas sueltas vs. en combos)
  parte?: number;
  // Texto del tooltip / lector de pantalla
  detalle?: string;
}

/*
  GRÁFICO DE BARRAS hecho con HTML y CSS (sin librerías).
  - vertical: una columna por día (facturación).
  - horizontal: un ranking (películas más vistas, productos más vendidos).
  El alto/ancho de cada barra es un porcentaje del valor máximo.
*/
@Component({
  selector: 'app-grafico-barras',
  templateUrl: './grafico-barras.html',
  styleUrl: './grafico-barras.scss',
})
export class GraficoBarras {
  datos = input.required<IBarra[]>();
  orientacion = input<'vertical' | 'horizontal'>('horizontal');
  moneda = input(false); // formatear los valores como $
  textoVacio = input('Sin datos en este período.');

  maximo = computed(() => Math.max(1, ...this.datos().map((d) => d.valor)));

  hayDatos = computed(() => this.datos().some((d) => d.valor > 0));

  porcentaje(valor: number) {
    return (valor / this.maximo()) * 100;
  }

  formatear(valor: number) {
    if (!this.moneda()) return valor.toLocaleString('es-AR');
    // En las columnas chicas, los miles se abrevian: $ 125 k
    if (this.orientacion() === 'vertical' && valor >= 10_000) return `$ ${Math.round(valor / 1000)} k`;
    return `$ ${Math.round(valor).toLocaleString('es-AR')}`;
  }
}
