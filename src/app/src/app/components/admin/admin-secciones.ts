import { NombreIcono } from '../compartidos/icono/iconos';
import { Permiso } from '../../interfaces/Usuario';

export interface ISeccionAdmin {
  ruta: string;
  icono: NombreIcono;
  titulo: string;
  descripcion: string;
  permiso: Permiso; // permiso del rol que hace falta para verla
}

// Una sola lista para el menú lateral, las tarjetas del panel y las rutas
export const SECCIONES_ADMIN: ISeccionAdmin[] = [
  { ruta: 'peliculas', icono: 'pelicula', titulo: 'Películas', descripcion: 'Catálogo, pósters y cartelera', permiso: 'peliculas' },
  { ruta: 'salas', icono: 'sala', titulo: 'Salas', descripcion: 'Salas y distribución de butacas', permiso: 'salas' },
  { ruta: 'funciones', icono: 'reloj', titulo: 'Funciones', descripcion: 'Horarios y asignación automática', permiso: 'funciones' },
  { ruta: 'candybar', icono: 'candy', titulo: 'Candy bar', descripcion: 'Productos, combos y categorías', permiso: 'candybar' },
  { ruta: 'promociones', icono: 'cupon', titulo: 'Promociones', descripcion: 'Cupones y recompensas por puntos', permiso: 'promociones' },
  { ruta: 'reportes', icono: 'grafico', titulo: 'Reportes', descripcion: 'Facturación, más vistas y candy', permiso: 'reportes' },
  { ruta: 'actividad', icono: 'lista', titulo: 'Actividad', descripcion: 'Quién hizo qué y cuándo', permiso: 'reportes' },
  { ruta: 'propuestas', icono: 'mas', titulo: 'Propuestas', descripcion: 'Películas que piden los clientes', permiso: 'propuestas' },
  { ruta: 'roles', icono: 'escudo', titulo: 'Roles', descripcion: 'Permisos y usuarios', permiso: 'roles' },
];
