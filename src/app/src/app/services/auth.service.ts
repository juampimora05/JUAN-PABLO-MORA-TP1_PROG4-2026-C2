import { computed, inject, Service, signal, WritableSignal } from '@angular/core';
import { Router } from '@angular/router';
import { User } from '@supabase/supabase-js';

import IUsuario, { IPerfil, Permiso, PERMISOS_ADMIN } from '../interfaces/Usuario';
import { Supabase } from './supabase.service';
import { Mensajes } from './mensajes.service';

@Service()
export class Auth {
  private supabaseS = inject(Supabase);
  private router = inject(Router);
  private mensajes = inject(Mensajes);

  // Usuario de Authentication (email, id, etc.)
  public usuarioActual: WritableSignal<User | null> = signal<User | null>(null);

  // Perfil de la tabla "usuarios" (nombre, rol, etc.)
  public perfil: WritableSignal<IPerfil | null> = signal<IPerfil | null>(null);

  // Señales calculadas: se actualizan solas cuando cambia "perfil"
  public esAdmin = computed(() => this.perfil()?.rol === 'admin');
  public esEmpleado = computed(() => this.perfil()?.rol === 'empleado');

  // Permisos del rol (vienen de la tabla roles). El admin tiene todos.
  public permisos = computed<Permiso[]>(() => {
    const perfil = this.perfil();
    if (!perfil) return [];
    if (perfil.rol === 'admin') return [...PERMISOS_ADMIN, 'validar'];
    return perfil.roles?.permisos ?? [];
  });

  // ¿Puede entrar a alguna sección del panel de administración?
  public accesoAdmin = computed(() => this.permisos().some((p) => PERMISOS_ADMIN.includes(p)));

  constructor() {
    // Cada vez que se inicia sesión, se cierra o se refresca el token
    this.supabaseS.Supabase.auth.onAuthStateChange((event, session) => {
      this.usuarioActual.set(session?.user ?? null);

      if (!session) {
        this.perfil.set(null);
      }
    });
  }

  tienePermiso(permiso: Permiso): boolean {
    return this.permisos().includes(permiso);
  }

  // =====================================
  // CARGAR PERFIL (lo usan los guards)
  // =====================================
  async cargarPerfil(): Promise<IPerfil | null> {
    const { data: sesion } = await this.supabaseS.Supabase.auth.getSession();
    const usuario = sesion.session?.user;

    if (!usuario) {
      this.perfil.set(null);
      return null;
    }

    // Si ya lo tenemos cargado y es el mismo usuario, no volvemos a consultar
    const actual = this.perfil();
    if (actual && actual.id === usuario.id) {
      return actual;
    }

    const { data, error } = await this.supabaseS.Supabase
      .from('usuarios')
      .select('*, roles(permisos)')
      .eq('id', usuario.id)
      .single();

    if (error) {
      console.log('Error al cargar perfil:', error.message);
      return null;
    }

    this.usuarioActual.set(usuario);
    this.perfil.set(data as IPerfil);
    return data as IPerfil;
  }

  // Vuelve a leer el perfil de la base (ej: después de una compra)
  async recargarPerfil() {
    this.perfil.set(null);
    return this.cargarPerfil();
  }

  // =====================================
  // REGISTRO
  // La fila en "usuarios" la crea un trigger en Supabase
  // (ver supabase/01-roles-y-usuarios.sql)
  // =====================================
  async registrar(usuario: IUsuario): Promise<boolean> {
    const { data, error } = await this.supabaseS.Supabase.auth.signUp({
      email: usuario.email,
      password: usuario.password,
      options: {
        data: {
          nombre: usuario.nombre,
          apellido: usuario.apellido,
          cumpleanos: usuario.cumpleanos,
          vacaciones: usuario.vacaciones,
          tipo_sangre: usuario.tipo_sangre,
          color_ojos: usuario.color_ojos,
        },
      },
    });

    if (error) {
      this.mensajes.error(this.traducirError(error.message));
      return false;
    }

    // Si Supabase pide confirmar el mail, no hay sesión todavía
    if (!data.session) {
      this.mensajes.info('Te enviamos un mail para confirmar tu cuenta.');
      this.router.navigateByUrl('/auth/login');
      return true;
    }

    this.mensajes.exito('¡Registro exitoso! Ya tenés tu cupón de primera compra.');
    await this.irSegunRol();
    return true;
  }

  // =====================================
  // LOGIN
  // =====================================
  async loguear(usuario: IUsuario): Promise<boolean> {
    const { error } = await this.supabaseS.Supabase.auth.signInWithPassword({
      email: usuario.email,
      password: usuario.password,
    });

    if (error) {
      this.mensajes.error(this.traducirError(error.message));
      return false;
    }

    await this.irSegunRol();
    return true;
  }

  // =====================================
  // CERRAR SESIÓN
  // =====================================
  async cerrarSesion() {
    const { error } = await this.supabaseS.Supabase.auth.signOut();

    if (error) {
      this.mensajes.error('No se pudo cerrar la sesión.');
      return;
    }

    this.usuarioActual.set(null);
    this.perfil.set(null);
    this.router.navigateByUrl('/');
  }

  // Después de loguearse, cada rol va a su pantalla
  private async irSegunRol() {
    const perfil = await this.cargarPerfil();

    if (!perfil) {
      this.router.navigateByUrl('/home');
    } else if (this.accesoAdmin()) {
      this.router.navigateByUrl('/admin');
    } else if (this.tienePermiso('validar')) {
      // El empleado va directo al validador de QR
      this.router.navigateByUrl('/empleado');
    } else {
      this.router.navigateByUrl('/home');
    }
  }

  // Mensajes de Supabase en castellano
  private traducirError(mensaje: string): string {
    if (mensaje.includes('Invalid login credentials')) return 'Email o contraseña incorrectos.';
    if (mensaje.includes('already registered')) return 'Ese email ya está registrado.';
    if (mensaje.includes('Email not confirmed')) return 'Tenés que confirmar tu email antes de ingresar.';
    if (mensaje.includes('Password should be')) return 'La contraseña debe tener al menos 6 caracteres.';
    return 'Ocurrió un error: ' + mensaje;
  }
}
