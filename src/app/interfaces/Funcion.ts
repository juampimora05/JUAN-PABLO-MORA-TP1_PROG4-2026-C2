import IPelicula from './Pelicula';
import ISala from './Sala';

export type Formato = '2D' | '3D' | '4D' | '5D';
export type Idioma = 'Castellano' | 'Subtitulada';

export default interface IFuncion {
  id?: number;
  pelicula_id: number;
  sala_id: number;
  inicio: string; // fecha y hora ISO
  fin?: string; // lo calcula la base (inicio + duración)
  fin_con_limpieza?: string; // fin + 30 minutos
  formato: Formato;
  idioma: Idioma;
  precio: number;
  precio_vip: number;
  cancelada?: boolean;
  creada_por?: string | null;
  // Cuando se consulta con .select('*, peliculas(*), salas(*)')
  peliculas?: IPelicula;
  salas?: ISala;
}
