import { NombreIcono } from '../compartidos/icono/iconos';

export interface ISeccionAdmin {
  ruta: string;
  icono: NombreIcono;
  titulo: string;
  descripcion: string;
  disponible: boolean; // false = todavía no está hecha
}

// Una sola lista para el menú lateral y para las tarjetas del panel
export const SECCIONES_ADMIN: ISeccionAdmin[] = [
  { ruta: 'peliculas', icono: 'pelicula', titulo: 'Películas', descripcion: 'Catálogo, pósters y cartelera', disponible: true },
  { ruta: 'salas', icono: 'sala', titulo: 'Salas', descripcion: 'Salas y distribución de butacas', disponible: true },
  { ruta: 'funciones', icono: 'reloj', titulo: 'Funciones', descripcion: 'Horarios y asignación automática', disponible: false },
  { ruta: 'candybar', icono: 'candy', titulo: 'Candy bar', descripcion: 'Productos, combos y categorías', disponible: false },
  { ruta: 'promociones', icono: 'entrada', titulo: 'Promociones', descripcion: 'Cupones y programa de puntos', disponible: false },
  { ruta: 'reportes', icono: 'grafico', titulo: 'Reportes', descripcion: 'Facturación, gráficos y actividad', disponible: false },
];
