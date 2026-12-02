// 'admin', 'empleado' y 'cliente' vienen de fábrica;
// el admin puede crear otros roles con permisos (tabla "roles")
export type Rol = string;

export type Permiso =
  | 'peliculas' | 'salas' | 'funciones' | 'candybar' | 'promociones'
  | 'reportes' | 'propuestas' | 'roles' | 'validar';

export interface IRol {
  nombre: string;
  descripcion: string | null;
  permisos: Permiso[];
  es_sistema: boolean;
}

// Datos que se usan para registrarse / loguearse
export default interface IUsuario {
  email: string;
  password: string;
  nombre?: string;
  apellido?: string;
  cumpleanos?: string;
  vacaciones?: number;
  tipo_sangre?: string;
  color_ojos?: string;
}

// Fila de la tabla "usuarios" (el perfil guardado en la base)
export interface IPerfil {
  id: string;
  email: string;
  nombre: string;
  apellido: string;
  cumpleanos: string;
  vacaciones: number;
  tipo_sangre: string;
  color_ojos: string;
  rol: Rol;
  puntos: number;
  credito: number;
  primera_compra_usada: boolean;
  roles?: { permisos: Permiso[] } | null; // permisos del rol (join con la tabla roles)
}

// Permisos que dan acceso a alguna sección del panel de administración
export const PERMISOS_ADMIN: Permiso[] = ['peliculas', 'salas', 'funciones', 'candybar', 'promociones', 'reportes', 'propuestas', 'roles'];
