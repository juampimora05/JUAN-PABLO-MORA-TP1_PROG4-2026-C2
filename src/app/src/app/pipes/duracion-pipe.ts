import { Pipe, PipeTransform } from '@angular/core';

// 125 -> "2 h 05 min"   |   90 -> "1 h 30 min"   |   45 -> "45 min"
@Pipe({
  name: 'duracion',
})
export class DuracionPipe implements PipeTransform {
  transform(minutos: number | null | undefined): string {
    if (!minutos) return '';

    const horas = Math.floor(minutos / 60);
    const resto = minutos % 60;

    if (horas === 0) return `${resto} min`;

    return `${horas} h ${String(resto).padStart(2, '0')} min`;
  }
}
