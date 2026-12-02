import { Component, input, output } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import IFuncion from '../../../interfaces/Funcion';
import { resumenSala } from '../../../utilidades/plantilla-sala';

/*
  TIRA DE ENTRADAS TROQUELADAS
  Cada horario es un ticket que se "arranca" para ir a comprar.
  Se usa en la cartelera (horarios de la película en el proyector)
  y en el detalle de la película.
*/
@Component({
  imports: [DatePipe, CurrencyPipe],
  selector: 'app-tira-entradas',
  styleUrl: './tira-entradas.scss',
  templateUrl: './tira-entradas.html',
})
export class TiraEntradas {
  funciones = input.required<IFuncion[]>();
  vendidas = input(new Map<number, number>());
  // Si se muestra el día (cuando la tira mezcla varios días)
  mostrarDia = input(false);
  // Precio especial de preventa, si corresponde
  precioPreventa = input<number | null>(null);
  // Bloquea la compra (película todavía no a la venta o restringida por edad)
  bloqueada = input(false);

  elegir = output<IFuncion>();
  // Función agotada: el usuario quiere anotarse en la lista de espera
  esperar = output<IFuncion>();

  readonly capacidad = resumenSala().total;

  vendidasDe(f: IFuncion) {
    return this.vendidas().get(f.id!) ?? 0;
  }

  agotada(f: IFuncion) {
    return this.vendidasDe(f) >= this.capacidad;
  }

  ultimas(f: IFuncion) {
    return !this.agotada(f) && this.vendidasDe(f) >= this.capacidad * 0.9;
  }

  arrancar(f: IFuncion) {
    if (this.bloqueada()) return;
    if (this.agotada(f)) {
      this.esperar.emit(f);
      return;
    }
    this.elegir.emit(f);
  }
}
