export type Rol = 'admin' | 'empleado' | 'cliente';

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
}
