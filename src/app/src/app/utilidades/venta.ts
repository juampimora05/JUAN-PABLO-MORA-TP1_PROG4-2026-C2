import IPelicula, { Clasificacion } from '../interfaces/Pelicula';
import { calcularEdad } from '../validadores/validadores';
import { desdeTexto, hoyTexto, sumarDias, aTexto } from './fechas';

/*
  REGLAS DE VENTA DE UNA PELÍCULA (mail del 08/03)

  - Sin fecha de estreno, o ya estrenada  -> se vende normal.
  - Estreno futuro CON preventa           -> se vende desde 7 días antes, con precio de preventa.
  - Estreno futuro SIN preventa            -> todavía no se vende ("Próximamente").
*/
export type EstadoVenta = 'en-venta' | 'preventa' | 'proximamente';

export const DIAS_PREVENTA = 7;

export function estaEstrenada(peli: IPelicula): boolean {
  return !peli.fecha_estreno || peli.fecha_estreno <= hoyTexto();
}

// Día en que abre la preventa (7 días antes del estreno)
export function inicioPreventa(peli: IPelicula): string | null {
  if (!peli.fecha_estreno) return null;
  return aTexto(sumarDias(desdeTexto(peli.fecha_estreno), -DIAS_PREVENTA));
}

export function estadoVenta(peli: IPelicula): EstadoVenta {
  if (estaEstrenada(peli)) return 'en-venta';

  const apertura = inicioPreventa(peli);
  if (peli.preventa_activa && apertura && hoyTexto() >= apertura) return 'preventa';

  return 'proximamente';
}

// ---------- Restricción de edad (mail del 12/02) ----------
export function edadMinima(clasificacion: Clasificacion): number {
  if (clasificacion === '+18') return 18;
  if (clasificacion === '+13') return 13;
  return 0;
}

// ¿Una persona con esa fecha de nacimiento puede comprar esta película?
export function puedeComprarPorEdad(cumpleanos: string | null | undefined, clasificacion: Clasificacion): boolean {
  const minima = edadMinima(clasificacion);
  if (minima === 0) return true;
  if (!cumpleanos) return false;
  return calcularEdad(cumpleanos) >= minima;
}

// Quita tildes y pasa a minúsculas: "Acción" -> "accion" (para el buscador)
export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}
