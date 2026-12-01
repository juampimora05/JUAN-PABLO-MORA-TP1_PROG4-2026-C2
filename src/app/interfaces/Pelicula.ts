export type Clasificacion = 'ATP' | '+13' | '+18';

export default interface IPelicula {
  id?: number;
  titulo: string;
  sinopsis: string;
  imagen: string;
  genero: string[];
  duracion: number; // minutos
  activa: boolean;
  clasificacion: Clasificacion; // ATP, +13 o +18
  fecha_estreno: string | null; // 'YYYY-MM-DD'. Si es futura, va a "Próximamente"
  preventa_activa: boolean; // venta 7 días antes del estreno
  precio_preventa: number | null; // precio especial durante la preventa
}

// Vista "peliculas_puntaje" (promedio de reseñas)
export interface IPuntaje {
  pelicula_id: number;
  promedio: number;
  cantidad: number;
}
