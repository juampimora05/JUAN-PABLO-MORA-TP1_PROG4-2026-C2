import { Component, computed, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';

import IPelicula, { IPuntaje } from '../../../interfaces/Pelicula';
import { Estrellas } from '../../compartidos/estrellas/estrellas';
import { ImagenRespaldo } from '../../../directivas/imagen-respaldo';
import { DuracionPipe } from '../../../pipes/duracion-pipe';
import { estadoVenta } from '../../../utilidades/venta';

// Tarjeta de una película en la cartelera. Recibe todo por input().
@Component({
  imports: [RouterLink, DatePipe, Estrellas, ImagenRespaldo, DuracionPipe],
  selector: 'app-tarjeta-pelicula',
  styleUrl: './tarjeta-pelicula.scss',
  templateUrl: './tarjeta-pelicula.html',
})
export class TarjetaPelicula {
  pelicula = input.required<IPelicula>();
  puntaje = input<IPuntaje | undefined>();
  ranking = input<number | null>(null); // 1, 2, 3 en "Más vendidas"

  estado = computed(() => estadoVenta(this.pelicula()));
}
