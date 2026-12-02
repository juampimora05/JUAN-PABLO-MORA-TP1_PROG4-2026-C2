import { Component, computed, inject, input, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import IPelicula from '../../../interfaces/Pelicula';
import IFuncion from '../../../interfaces/Funcion';
import { Auth } from '../../../services/auth.service';
import { PeliculaService } from '../../../services/pelicula.service';
import { FuncionService } from '../../../services/funcion.service';
import { IResenaPublica, ResenaService } from '../../../services/resena.service';
import { Mensajes } from '../../../services/mensajes.service';
import { Confirmacion } from '../../../services/confirmacion.service';
import { Icono } from '../../compartidos/icono/icono';
import { Estrellas } from '../../compartidos/estrellas/estrellas';
import { ErrorCampo } from '../../compartidos/error-campo/error-campo';
import { ImagenRespaldo } from '../../../directivas/imagen-respaldo';
import { TiraEntradas } from '../tira-entradas/tira-entradas';
import { DuracionPipe } from '../../../pipes/duracion-pipe';
import { aTexto } from '../../../utilidades/fechas';
import { resumenSala } from '../../../utilidades/plantilla-sala';
import { edadMinima, estadoVenta, inicioPreventa, puedeComprarPorEdad } from '../../../utilidades/venta';
import { EsperaService } from '../../../services/espera.service';

interface IDiaFunciones {
  clave: string; // 'YYYY-MM-DD'
  fecha: Date;
  funciones: IFuncion[];
}

@Component({
  imports: [ReactiveFormsModule, RouterLink, DatePipe, CurrencyPipe, Icono, Estrellas, ErrorCampo, ImagenRespaldo, DuracionPipe, TiraEntradas],
  selector: 'app-detalle-pelicula',
  styleUrl: './detalle-pelicula.scss',
  templateUrl: './detalle-pelicula.html',
})
export class DetallePelicula {
  authS = inject(Auth);
  esperaS = inject(EsperaService);
  private router = inject(Router);
  private peliculaS = inject(PeliculaService);
  private funcionS = inject(FuncionService);
  private resenaS = inject(ResenaService);
  private mensajes = inject(Mensajes);
  private confirmacion = inject(Confirmacion);

  // Viene de la URL /pelicula/:id (withComponentInputBinding en app.config)
  id = input.required<string>();

  readonly capacidad = resumenSala().total;

  pelicula = signal<IPelicula | null>(null);
  funciones = signal<IFuncion[]>([]);
  vendidas = signal(new Map<number, number>());
  resenas = signal<IResenaPublica[]>([]);
  diaElegido = signal<string | null>(null);
  cargando = signal(true);
  guardandoResena = signal(false);

  // ---------- Datos calculados ----------
  estado = computed(() => (this.pelicula() ? estadoVenta(this.pelicula()!) : 'en-venta'));
  aperturaPreventa = computed(() => (this.pelicula() ? inicioPreventa(this.pelicula()!) : null));
  edadRequerida = computed(() => (this.pelicula() ? edadMinima(this.pelicula()!.clasificacion) : 0));

  // Si está logueado y no tiene la edad, no puede comprar (mail del 12/02)
  bloqueadoPorEdad = computed(() => {
    const peli = this.pelicula();
    const perfil = this.authS.perfil();
    return !!peli && !!perfil && !puedeComprarPorEdad(perfil.cumpleanos, peli.clasificacion);
  });

  promedio = computed(() => {
    const lista = this.resenas();
    if (lista.length === 0) return 0;
    return Math.round((lista.reduce((suma, r) => suma + r.estrellas, 0) / lista.length) * 10) / 10;
  });

  miResena = computed(() => this.resenas().find((r) => r.usuario_id === this.authS.perfil()?.id) ?? null);

  // Funciones agrupadas por día
  dias = computed<IDiaFunciones[]>(() => {
    const grupos = new Map<string, IFuncion[]>();
    for (const f of this.funciones()) {
      const clave = aTexto(new Date(f.inicio));
      grupos.set(clave, [...(grupos.get(clave) ?? []), f]);
    }
    return [...grupos.entries()].map(([clave, funciones]) => ({
      clave,
      fecha: new Date(funciones[0].inicio),
      funciones,
    }));
  });

  funcionesDelDia = computed(() => {
    const elegido = this.diaElegido() ?? this.dias()[0]?.clave;
    return this.dias().find((d) => d.clave === elegido)?.funciones ?? [];
  });

  // ---------- Formulario de reseña ----------
  puntajeElegido = signal(0);

  formResena = new FormGroup({
    comentario: new FormControl('', [Validators.maxLength(280)]),
  });

  async ngOnInit() {
    const id = Number(this.id());

    const [peli, funciones, resenas] = await Promise.all([
      this.peliculaS.obtenerPorId(id),
      this.funcionS.obtenerProximasDePelicula(id),
      this.resenaS.obtenerDePelicula(id),
      this.authS.cargarPerfil(),
    ]);

    if (!peli || !peli.activa) {
      this.mensajes.error('La película no está disponible.');
      this.router.navigate(['/home']);
      return;
    }

    this.pelicula.set(peli);
    this.funciones.set(funciones);
    this.resenas.set(resenas);
    this.vendidas.set(await this.funcionS.obtenerVendidas(funciones.map((f) => f.id!)));
    this.cargarMiResenaEnFormulario();
    this.cargando.set(false);
  }

  // ---------- Funciones ----------
  vendidasDe(f: IFuncion) {
    return this.vendidas().get(f.id!) ?? 0;
  }

  agotada(f: IFuncion) {
    return this.vendidasDe(f) >= this.capacidad;
  }

  ultimasButacas(f: IFuncion) {
    return !this.agotada(f) && this.vendidasDe(f) >= this.capacidad * 0.9;
  }

  puedeComprar() {
    return this.estado() !== 'proximamente' && !this.bloqueadoPorEdad();
  }

  comprar(f: IFuncion) {
    if (!this.puedeComprar() || this.agotada(f)) return;
    this.router.navigate(['/comprar', f.id]);
  }

  // ---------- Reseñas ----------
  private cargarMiResenaEnFormulario() {
    const mia = this.miResena();
    this.puntajeElegido.set(mia?.estrellas ?? 0);
    this.formResena.setValue({ comentario: mia?.comentario ?? '' });
  }

  async guardarResena() {
    const perfil = this.authS.perfil();
    const peli = this.pelicula();
    if (!perfil || !peli) return;

    if (this.puntajeElegido() === 0) {
      this.mensajes.error('Elegí de 1 a 5 estrellas.');
      return;
    }

    if (this.formResena.invalid) {
      this.formResena.markAllAsTouched();
      return;
    }

    this.guardandoResena.set(true);
    const ok = await this.resenaS.guardar(
      peli.id!,
      perfil.id,
      this.puntajeElegido(),
      this.formResena.value.comentario?.trim() ?? '',
    );
    this.guardandoResena.set(false);

    if (ok) {
      this.mensajes.exito(this.miResena() ? 'Reseña actualizada.' : '¡Gracias por tu reseña!');
      this.resenas.set(await this.resenaS.obtenerDePelicula(peli.id!));
    } else {
      this.mensajes.error('No se pudo guardar la reseña.');
    }
  }

  async eliminarResena() {
    const mia = this.miResena();
    if (!mia) return;

    const ok = await this.confirmacion.preguntar('Eliminar reseña', '¿Querés borrar tu reseña?', 'Eliminar');
    if (!ok) return;

    if (await this.resenaS.eliminar(mia.id)) {
      this.mensajes.exito('Reseña eliminada.');
      this.resenas.set(await this.resenaS.obtenerDePelicula(this.pelicula()!.id!));
      this.cargarMiResenaEnFormulario();
    }
  }
}
