import { inject, Service } from '@angular/core';
import { Supabase } from './supabase.service';
import { IPerfil, IRol } from '../interfaces/Usuario';

/*
  ROLES CONFIGURABLES (U6, A8)
  La base controla las reglas (trigger controlar_roles):
  el rol admin no se toca, los de sistema no se borran, un rol con usuarios no se borra
  y nadie se cambia el rol a sí mismo.
*/
@Service()
export class RolService {
  private supabaseS = inject(Supabase);

  async obtenerRoles(): Promise<IRol[]> {
    const { data } = await this.supabaseS.Supabase.from('roles').select('*').order('es_sistema', { ascending: false }).order('nombre');
    return (data ?? []) as IRol[];
  }

  async guardarRol(rol: IRol, nuevo: boolean): Promise<string | null> {
    const { error } = nuevo
      ? await this.supabaseS.Supabase.from('roles').insert({ nombre: rol.nombre, descripcion: rol.descripcion, permisos: rol.permisos })
      : await this.supabaseS.Supabase.from('roles').update({ descripcion: rol.descripcion, permisos: rol.permisos }).eq('nombre', rol.nombre);
    return error ? this.traducirError(error.message, error.code) : null;
  }

  async eliminarRol(nombre: string): Promise<string | null> {
    const { error } = await this.supabaseS.Supabase.from('roles').delete().eq('nombre', nombre);
    return error ? this.traducirError(error.message, error.code) : null;
  }

  // Usuarios para asignar roles (RLS: solo con permiso "roles")
  async obtenerUsuarios(): Promise<IPerfil[]> {
    const { data } = await this.supabaseS.Supabase.from('usuarios')
      .select('id, nombre, apellido, email, rol')
      .order('apellido');
    return (data ?? []) as IPerfil[];
  }

  async asignarRol(usuarioId: string, rol: string): Promise<string | null> {
    const { error } = await this.supabaseS.Supabase.from('usuarios').update({ rol }).eq('id', usuarioId);
    return error ? this.traducirError(error.message, error.code) : null;
  }

  private traducirError(mensaje: string, codigo?: string): string {
    if (codigo === '23505') return 'Ya existe un rol con ese nombre.';
    const errores: Record<string, string> = {
      ROL_CLIENTE_SIN_PERMISOS: 'El rol cliente es el de todos los registrados: no puede tener permisos.',
      ROL_ADMIN_FIJO: 'El rol admin tiene todos los permisos y no se puede modificar.',
      ROL_DE_SISTEMA: 'Los roles de sistema no se pueden borrar ni renombrar.',
      ROL_CON_USUARIOS: 'Hay usuarios con este rol: asignales otro antes de borrarlo.',
      PERMISO_INVALIDO: 'Hay un permiso que no existe.',
      NO_CAMBIAR_PROPIO_ROL: 'No podés cambiar tu propio rol (para no quedarte sin acceso).',
    };
    const clave = Object.keys(errores).find((k) => mensaje.includes(k));
    return clave ? errores[clave] : 'No se pudo guardar el cambio.';
  }
}
