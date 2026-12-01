// Ayudas para trabajar con fechas en hora LOCAL (Argentina).
// Los strings 'YYYY-MM-DD' son los que usa el selector de fecha.

// 'YYYY-MM-DD' -> Date a las 00:00 locales
export function desdeTexto(texto: string): Date {
  const [anio, mes, dia] = texto.split('-').map(Number);
  return new Date(anio, mes - 1, dia);
}

// Date -> 'YYYY-MM-DD'
export function aTexto(fecha: Date): string {
  return fecha.toLocaleDateString('sv-SE');
}

export function hoyTexto(): string {
  return aTexto(new Date());
}

export function sumarDias(fecha: Date, dias: number): Date {
  return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() + dias);
}

// Lunes de la semana de esa fecha, a las 00:00
export function inicioDeSemana(fecha: Date): Date {
  const diaSemana = (fecha.getDay() + 6) % 7; // lunes = 0 ... domingo = 6
  return sumarDias(fecha, -diaSemana);
}

export function diasEntre(desde: Date, hasta: Date): number {
  return Math.round((hasta.getTime() - desde.getTime()) / 86_400_000);
}

/*
  Arma todos los horarios de una programación recurrente.
  Ej: del 01/12 al 31/12, días [1, 2, 5] (lun, mar, vie), horas ['18:00']
  -> todos los lunes, martes y viernes de diciembre a las 18:00
  diasSemana usa getDay(): 0 = domingo, 1 = lunes ... 6 = sábado
*/
export function generarInicios(desde: string, hasta: string, diasSemana: number[], horas: string[]): Date[] {
  const inicios: Date[] = [];
  const fin = desdeTexto(hasta);

  for (let dia = desdeTexto(desde); dia <= fin; dia = sumarDias(dia, 1)) {
    if (!diasSemana.includes(dia.getDay())) continue;

    for (const hora of [...horas].sort()) {
      const [h, m] = hora.split(':').map(Number);
      inicios.push(new Date(dia.getFullYear(), dia.getMonth(), dia.getDate(), h, m));
    }
  }

  return inicios;
}

// Horarios de cine cada 30 minutos, de 10:00 a 23:30
export const HORARIOS = Array.from({ length: 28 }, (_, i) => {
  const minutos = 10 * 60 + i * 30;
  return `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`;
});

export const DIAS_SEMANA = [
  { valor: 1, corto: 'Lun', largo: 'Lunes' },
  { valor: 2, corto: 'Mar', largo: 'Martes' },
  { valor: 3, corto: 'Mié', largo: 'Miércoles' },
  { valor: 4, corto: 'Jue', largo: 'Jueves' },
  { valor: 5, corto: 'Vie', largo: 'Viernes' },
  { valor: 6, corto: 'Sáb', largo: 'Sábado' },
  { valor: 0, corto: 'Dom', largo: 'Domingo' },
];
