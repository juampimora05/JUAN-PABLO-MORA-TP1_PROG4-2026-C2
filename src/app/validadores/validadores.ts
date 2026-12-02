import { AbstractControl, ValidatorFn } from '@angular/forms';

// Igual que en clase 04: el validador recibe el control y
// devuelve null si está bien, o un objeto con el error si falla.

// Calcula la edad a partir de una fecha 'YYYY-MM-DD'
export function calcularEdad(fecha: string): number {
  const nacimiento = new Date(fecha + 'T00:00:00');
  const hoy = new Date();

  let edad = hoy.getFullYear() - nacimiento.getFullYear();
  const mes = hoy.getMonth() - nacimiento.getMonth();

  // Si todavía no cumplió años este año, le restamos uno
  if (mes < 0 || (mes === 0 && hoy.getDate() < nacimiento.getDate())) {
    edad--;
  }

  return edad;
}

// La fecha no puede ser posterior a hoy
export function fechaNoFutura(): ValidatorFn {
  return (control: AbstractControl) => {
    if (!control.value) return null;

    const fecha = new Date(control.value + 'T00:00:00');
    return fecha > new Date() ? { fechaFutura: true } : null;
  };
}

// Edad entre un mínimo y un máximo (ej: entre 0 y 120)
export function edadEntre(minima: number, maxima: number): ValidatorFn {
  return (control: AbstractControl) => {
    if (!control.value) return null;

    const edad = calcularEdad(control.value);

    if (edad < minima) return { edadMinima: minima };
    if (edad > maxima) return { edadMaxima: maxima };
    return null;
  };
}

// Solo letras (con tildes, ñ y espacios)
export function soloLetras(): ValidatorFn {
  return (control: AbstractControl) => {
    if (!control.value) return null;

    const valido = /^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]+$/.test(control.value);
    return valido ? null : { soloLetras: true };
  };
}

// Que no sea solo espacios en blanco ("   " pasa el required pero no es un texto)
export function sinEspaciosVacios(): ValidatorFn {
  return (control: AbstractControl) => {
    if (!control.value) return null;
    return String(control.value).trim().length > 0 ? null : { soloEspacios: true };
  };
}

// Al menos un elemento elegido (para listas como los géneros)
export function minimoUno(): ValidatorFn {
  return (control: AbstractControl) => {
    const valor = control.value as unknown[] | null;
    return valor && valor.length > 0 ? null : { minimoUno: true };
  };
}

// La fecha tiene que ser posterior a hoy (ej: estreno con preventa)
export function fechaFutura(): ValidatorFn {
  return (control: AbstractControl) => {
    if (!control.value) return null;

    const hoy = new Date().toLocaleDateString('sv-SE'); // 'YYYY-MM-DD'
    return control.value > hoy ? null : { noEsFutura: true };
  };
}

// Validador de GRUPO: compara dos campos de fecha 'YYYY-MM-DD'.
// "hasta" no puede ser anterior a "desde" ni el rango pasar de maxDias.
export function rangoDeFechas(campoDesde: string, campoHasta: string, maxDias: number): ValidatorFn {
  return (grupo: AbstractControl) => {
    const desde = grupo.get(campoDesde)?.value as string | null;
    const hasta = grupo.get(campoHasta)?.value as string | null;

    if (!desde || !hasta) return null;
    if (hasta < desde) return { rangoInvertido: true };

    const dias = (new Date(hasta).getTime() - new Date(desde).getTime()) / 86_400_000;
    return dias > maxDias ? { rangoLargo: maxDias } : null;
  };
}

// Exactamente N dígitos (ignora espacios): número de tarjeta, CVV
export function digitosExactos(cantidad: number): ValidatorFn {
  return (control: AbstractControl) => {
    if (!control.value) return null;
    const digitos = String(control.value).replace(/\s/g, '');
    return /^\d+$/.test(digitos) && digitos.length === cantidad ? null : { digitosExactos: cantidad };
  };
}

// Vencimiento 'MM/AA' que no esté vencido
export function vencimientoValido(): ValidatorFn {
  return (control: AbstractControl) => {
    if (!control.value) return null;
    const partes = /^(\d{2})\/(\d{2})$/.exec(control.value);
    if (!partes) return { vencimiento: true };

    const mes = Number(partes[1]);
    const anio = 2000 + Number(partes[2]);
    if (mes < 1 || mes > 12) return { vencimiento: true };

    // Vale hasta el último día del mes de vencimiento
    const fin = new Date(anio, mes, 0, 23, 59, 59);
    return fin >= new Date() ? null : { vencida: true };
  };
}
