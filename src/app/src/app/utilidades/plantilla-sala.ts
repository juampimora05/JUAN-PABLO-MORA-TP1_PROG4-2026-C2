import { TipoButaca } from '../interfaces/Compra';

/*
  PLANTILLA FIJA DE LAS SALAS (consigna: "la forma de nuestras salas es siempre la misma")

  - 20 filas, de la A a la T.
  - 3 bloques por fila separados por pasillos: 4 + 20 + 4 = 28 butacas.
  - Filas J y K: adaptadas para personas con discapacidad, 2 + 10 + 2 = 14 butacas.
  - Filas R, S y T: butacas VIP (precio más alto).

  Capacidad total: 18 filas x 28 + 2 filas x 14 = 532 butacas.
  Como la forma es siempre igual, no se guarda en la base: se genera acá.
*/

export interface IButaca {
  fila: string; // 'A' a 'T'
  numero: number; // 1 a 28 (en las accesibles, 1 a 14)
  tipo: TipoButaca;
}

export interface IFilaSala {
  fila: string;
  tipo: TipoButaca;
  bloques: IButaca[][]; // siempre 3 bloques (izquierda, centro, derecha)
}

export const FILAS = 'ABCDEFGHIJKLMNOPQRST'.split('');
export const FILAS_ACCESIBLES = ['J', 'K'];
export const FILAS_VIP = ['R', 'S', 'T'];

const BLOQUES_NORMALES = [4, 20, 4];
const BLOQUES_ACCESIBLES = [2, 10, 2];

export function tipoDeFila(fila: string): TipoButaca {
  if (FILAS_ACCESIBLES.includes(fila)) return 'accesible';
  if (FILAS_VIP.includes(fila)) return 'vip';
  return 'normal';
}

// Arma las 20 filas con sus butacas numeradas
export function generarSala(): IFilaSala[] {
  return FILAS.map((fila) => {
    const tipo = tipoDeFila(fila);
    const tamanios = tipo === 'accesible' ? BLOQUES_ACCESIBLES : BLOQUES_NORMALES;

    let numero = 1;
    const bloques = tamanios.map((cantidad) =>
      Array.from({ length: cantidad }, () => ({ fila, numero: numero++, tipo })),
    );

    return { fila, tipo, bloques };
  });
}

// Cantidad de butacas de cada tipo y total
export function resumenSala() {
  const butacas = generarSala().flatMap((f) => f.bloques.flat());
  return {
    total: butacas.length,
    normales: butacas.filter((b) => b.tipo === 'normal').length,
    vip: butacas.filter((b) => b.tipo === 'vip').length,
    accesibles: butacas.filter((b) => b.tipo === 'accesible').length,
  };
}

// Clave única de una butaca, ej: "F-12"
export function claveButaca(fila: string, numero: number): string {
  return `${fila}-${numero}`;
}
