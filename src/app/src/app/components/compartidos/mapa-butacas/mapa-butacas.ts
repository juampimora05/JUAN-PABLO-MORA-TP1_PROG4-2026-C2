import { Component, input, output } from '@angular/core';
import { claveButaca, generarSala, IButaca } from '../../../utilidades/plantilla-sala';

/*
  MAPA DE BUTACAS REUTILIZABLE

  En el admin:   <app-mapa-butacas />                       (solo mirar)
  En la compra:  <app-mapa-butacas
                    [seleccionable]="true"
                    [ocupadas]="ocupadas()"
                    [seleccionadas]="elegidas()"
                    (alternar)="tocarButaca($event)" />

  input()  = datos que recibe del componente padre
  output() = evento que le avisa al padre (qué butaca se tocó)
*/
@Component({
  imports: [],
  selector: 'app-mapa-butacas',
  styleUrl: './mapa-butacas.scss',
  templateUrl: './mapa-butacas.html',
})
export class MapaButacas {
  // Claves "F-12" de butacas ya vendidas
  ocupadas = input<Set<string>>(new Set());

  // Claves de las butacas que eligió el usuario
  seleccionadas = input<Set<string>>(new Set());

  // Claves que OTRAS personas están eligiendo en este momento (tiempo real)
  enSeleccion = input<Set<string>>(new Set());

  // false = solo mirar (admin); true = se pueden elegir
  seleccionable = input(false);

  alternar = output<IButaca>();

  // La plantilla es siempre la misma: se genera una sola vez
  readonly filas = generarSala();

  clave(butaca: IButaca) {
    return claveButaca(butaca.fila, butaca.numero);
  }

  estaOcupada(butaca: IButaca) {
    return this.ocupadas().has(this.clave(butaca));
  }

  laEligeOtro(butaca: IButaca) {
    return this.enSeleccion().has(this.clave(butaca)) && !this.estaSeleccionada(butaca);
  }

  estaSeleccionada(butaca: IButaca) {
    return this.seleccionadas().has(this.clave(butaca));
  }

  descripcion(butaca: IButaca) {
    const tipos = { normal: '', vip: ' - VIP', accesible: ' - Accesible' };
    const estado = this.estaOcupada(butaca) ? ' (ocupada)' : this.laEligeOtro(butaca) ? ' (otra persona la está eligiendo)' : '';
    return `Fila ${butaca.fila}, butaca ${butaca.numero}${tipos[butaca.tipo]}${estado}`;
  }

  tocar(butaca: IButaca) {
    if (!this.seleccionable() || this.estaOcupada(butaca) || this.laEligeOtro(butaca)) return;
    this.alternar.emit(butaca);
  }
}
