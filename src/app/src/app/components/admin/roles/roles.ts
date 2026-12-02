import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import { IPerfil, IRol, Permiso } from '../../../interfaces/Usuario';
import { RolService } from '../../../services/rol.service';
import { Auth } from '../../../services/auth.service';
import { Mensajes } from '../../../services/mensajes.service';
import { Confirmacion } from '../../../services/confirmacion.service';
import { Icono } from '../../compartidos/icono/icono';
import { ErrorCampo } from '../../compartidos/error-campo/error-campo';
import { SECCIONES_ADMIN } from '../admin-secciones';
import { soloLetras } from '../../../validadores/validadores';

/*
  ROLES Y PERMISOS (U6, A8)
  Un rol es una lista de permisos: cada permiso abre una sección del admin
  (o el validador de entradas). Las reglas de seguridad las controla la base.
*/
@Component({
  imports: [ReactiveFormsModule, Icono, ErrorCampo],
  selector: 'app-roles',
  templateUrl: './roles.html',
  styleUrl: './roles.scss',
})
export class Roles implements OnInit {
  private rolS = inject(RolService);
  private mensajes = inject(Mensajes);
  private confirmacion = inject(Confirmacion);
  authS = inject(Auth);

  // Permisos con su nombre para mostrar (las secciones del admin + validar)
  readonly permisos: { valor: Permiso; texto: string }[] = [
    // "actividad" usa el mismo permiso que "reportes": no se repite
    ...SECCIONES_ADMIN.filter((s) => s.ruta !== 'actividad').map((s) => ({
      valor: s.permiso,
      texto: s.permiso === 'reportes' ? 'Reportes y actividad' : s.titulo,
    })),
    { valor: 'validar', texto: 'Validar entradas y candy' },
  ];

  roles = signal<IRol[]>([]);
  usuarios = signal<IPerfil[]>([]);
  busqueda = signal('');

  // Cambios sin guardar de cada rol: { empleado: ['validar', 'reportes'] }
  cambios = signal<Record<string, Permiso[]>>({});

  usuariosFiltrados = computed(() => {
    const texto = this.busqueda().trim().toLowerCase();
    if (!texto) return this.usuarios();
    return this.usuarios().filter((u) => `${u.nombre} ${u.apellido} ${u.email} ${u.rol}`.toLowerCase().includes(texto));
  });

  formRol = new FormGroup({
    nombre: new FormControl('', [Validators.required, Validators.minLength(3), Validators.maxLength(30), soloLetras()]),
    descripcion: new FormControl('', Validators.maxLength(80)),
  });
  permisosNuevo = signal<Permiso[]>([]);
  creando = signal(false);

  async ngOnInit() {
    await this.cargar();
  }

  private async cargar() {
    const [roles, usuarios] = await Promise.all([this.rolS.obtenerRoles(), this.rolS.obtenerUsuarios()]);
    this.roles.set(roles);
    this.usuarios.set(usuarios);
    this.cambios.set({});
  }

  cantidadUsuarios(rol: string) {
    return this.usuarios().filter((u) => u.rol === rol).length;
  }

  // =====================================================
  // PERMISOS DE UN ROL
  // =====================================================
  permisosDe(rol: IRol): Permiso[] {
    if (rol.nombre === 'admin') return this.permisos.map((p) => p.valor);
    return this.cambios()[rol.nombre] ?? rol.permisos;
  }

  tieneCambios(rol: IRol) {
    return rol.nombre in this.cambios();
  }

  alternarPermiso(rol: IRol, permiso: Permiso) {
    const actuales = this.permisosDe(rol);
    const nuevos = actuales.includes(permiso) ? actuales.filter((p) => p !== permiso) : [...actuales, permiso];
    this.cambios.update((c) => ({ ...c, [rol.nombre]: nuevos }));
  }

  descartar(rol: IRol) {
    this.cambios.update((c) => {
      const { [rol.nombre]: _, ...resto } = c;
      return resto;
    });
  }

  async guardarPermisos(rol: IRol) {
    const error = await this.rolS.guardarRol({ ...rol, permisos: this.permisosDe(rol) }, false);
    if (error) {
      this.mensajes.error(error);
      return;
    }
    this.mensajes.exito(`Permisos de "${rol.nombre}" guardados.`);
    await this.cargar();
  }

  async eliminarRol(rol: IRol) {
    const ok = await this.confirmacion.preguntar('Eliminar rol', `¿Eliminar el rol "${rol.nombre}"?`, 'Eliminar');
    if (!ok) return;
    const error = await this.rolS.eliminarRol(rol.nombre);
    if (error) {
      this.mensajes.error(error);
      return;
    }
    this.mensajes.exito('Rol eliminado.');
    await this.cargar();
  }

  // =====================================================
  // NUEVO ROL
  // =====================================================
  alternarPermisoNuevo(permiso: Permiso) {
    this.permisosNuevo.update((p) => (p.includes(permiso) ? p.filter((x) => x !== permiso) : [...p, permiso]));
  }

  async crearRol() {
    if (this.formRol.invalid) {
      this.formRol.markAllAsTouched();
      return;
    }
    const v = this.formRol.getRawValue();
    this.creando.set(true);
    const error = await this.rolS.guardarRol(
      { nombre: v.nombre!.trim().toLowerCase(), descripcion: v.descripcion?.trim() || null, permisos: this.permisosNuevo(), es_sistema: false },
      true,
    );
    this.creando.set(false);
    if (error) {
      this.mensajes.error(error);
      return;
    }
    this.mensajes.exito('Rol creado. Ya lo podés asignar a un usuario.');
    this.formRol.reset();
    this.permisosNuevo.set([]);
    await this.cargar();
  }

  // =====================================================
  // ASIGNAR ROL A UN USUARIO
  // =====================================================
  async cambiarRol(usuario: IPerfil, evento: Event) {
    const select = evento.target as HTMLSelectElement;
    const nuevo = select.value;

    const ok = await this.confirmacion.preguntar(
      'Cambiar rol',
      `${usuario.nombre} ${usuario.apellido} pasa de "${usuario.rol}" a "${nuevo}". Va a ver las secciones de su nuevo rol la próxima vez que entre.`,
      'Cambiar rol',
    );
    if (!ok) {
      select.value = usuario.rol; // vuelve a mostrar el rol que tenía
      return;
    }

    const error = await this.rolS.asignarRol(usuario.id, nuevo);
    if (error) {
      this.mensajes.error(error);
      select.value = usuario.rol;
      return;
    }
    this.mensajes.exito('Rol actualizado.');
    await this.cargar();
  }
}
