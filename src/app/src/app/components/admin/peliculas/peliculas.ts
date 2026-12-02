import { Component, computed, inject, OnDestroy, OnInit, signal, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';

import IPelicula, { Clasificacion } from '../../../interfaces/Pelicula';
import { PeliculaService } from '../../../services/pelicula.service';
import { Mensajes } from '../../../services/mensajes.service';
import { Confirmacion } from '../../../services/confirmacion.service';
import { ErrorCampo } from '../../compartidos/error-campo/error-campo';
import { Icono } from '../../compartidos/icono/icono';
import { SelectorFecha } from '../../compartidos/selector-fecha/selector-fecha';
import { DuracionPipe } from '../../../pipes/duracion-pipe';
import { GENEROS } from '../../../utilidades/generos';
import { fechaFutura, minimoUno } from '../../../validadores/validadores';

@Component({
  selector: 'app-peliculas-admin',
  imports: [ReactiveFormsModule, DatePipe, ErrorCampo, Icono, SelectorFecha, DuracionPipe],
  templateUrl: './peliculas.html',
  styleUrls: ['./peliculas.scss'],
})
export class Peliculas implements OnInit, OnDestroy {
  peliculaS = inject(PeliculaService);
  mensajes = inject(Mensajes);
  confirmacion = inject(Confirmacion);

  // SIGNALS: cuando cambian, Angular vuelve a dibujar la pantalla solo.
  vistaActual = signal<'lista' | 'formulario'>('lista');
  modoFormulario = signal<'agregar' | 'editar'>('agregar');
  peliculas = signal<IPelicula[]>([]);
  imagenPreview = signal<string | null>(null);
  guardando = signal(false);

  // Géneros que se muestran como casillas: la lista fija + los que
  // ya tenga la película (por si se cargó alguno distinto antes)
  generosExtra = signal<string[]>([]);
  opcionesGeneros = computed(() => [...new Set([...GENEROS, ...this.generosExtra()])]);

  readonly clasificaciones: { valor: Clasificacion; texto: string }[] = [
    { valor: 'ATP', texto: 'ATP - Apta todo público' },
    { valor: '+13', texto: '+13 - Mayores de 13 años' },
    { valor: '+18', texto: '+18 - Mayores de 18 años' },
  ];

  readonly hoy = new Date().toLocaleDateString('sv-SE'); // 'YYYY-MM-DD'

  // Al aceptar una propuesta se llega con ?propuestaTitulo=...&propuestaSinopsis=...
  // withComponentInputBinding() pasa los query params a estos inputs.
  propuestaTitulo = input<string>();
  propuestaSinopsis = input<string>();
  desdePropuesta = signal(false);

  peliculaSeleccionada: IPelicula | null = null;
  archivoImagen: File | null = null;

  private suscripcion?: Subscription;

  formulario = new FormGroup({
    titulo: new FormControl('', Validators.required),
    duracion: new FormControl(0, [Validators.required, Validators.min(1), Validators.max(400)]),
    imagen: new FormControl(''),
    genero: new FormControl<string[]>([], minimoUno()),
    sinopsis: new FormControl('', [Validators.required, Validators.minLength(10)]),
    clasificacion: new FormControl<Clasificacion>('ATP', Validators.required),
    fecha_estreno: new FormControl<string | null>(null),
    preventa_activa: new FormControl(false),
    precio_preventa: new FormControl<number | null>(null),
    activa: new FormControl(true),
  });

  ngOnInit() {
    this.cargarPeliculas();

    // Viene de aceptar una propuesta: abre "Agregar" con los datos precargados
    if (this.propuestaTitulo()) {
      this.abrirAgregar();
      this.formulario.patchValue({ titulo: this.propuestaTitulo()!, sinopsis: this.propuestaSinopsis() ?? '' });
      this.desdePropuesta.set(true);
    }

    // Si se activa la preventa, el estreno y el precio pasan a ser obligatorios
    this.suscripcion = this.formulario.controls.preventa_activa.valueChanges.subscribe((activa) => {
      this.ajustarValidacionesPreventa(!!activa);
    });
  }

  ngOnDestroy() {
    this.suscripcion?.unsubscribe();
  }

  private ajustarValidacionesPreventa(activa: boolean) {
    const { fecha_estreno, precio_preventa } = this.formulario.controls;

    if (activa) {
      fecha_estreno.setValidators([Validators.required, fechaFutura()]);
      precio_preventa.setValidators([Validators.required, Validators.min(1)]);
    } else {
      fecha_estreno.clearValidators();
      precio_preventa.clearValidators();
    }

    fecha_estreno.updateValueAndValidity();
    precio_preventa.updateValueAndValidity();
  }

  // ================================
  // CARGAR PELÍCULAS
  // ================================
  async cargarPeliculas() {
    this.peliculas.set(await this.peliculaS.obtenerPeliculas());
  }

  // ¿La película todavía no se estrenó?
  esProximamente(peli: IPelicula) {
    return !!peli.fecha_estreno && peli.fecha_estreno > this.hoy;
  }

  // ================================
  // GÉNEROS (casillas)
  // ================================
  tieneGenero(genero: string) {
    return this.formulario.controls.genero.value?.includes(genero) ?? false;
  }

  alternarGenero(genero: string) {
    const control = this.formulario.controls.genero;
    const actuales = control.value ?? [];

    control.setValue(
      actuales.includes(genero) ? actuales.filter((g) => g !== genero) : [...actuales, genero],
    );
    control.markAsTouched();
  }

  // ================================
  // ABRIR FORMULARIO PARA AGREGAR
  // ================================
  abrirAgregar() {
    this.desdePropuesta.set(false);
    this.modoFormulario.set('agregar');
    this.peliculaSeleccionada = null;
    this.archivoImagen = null;
    this.imagenPreview.set(null);
    this.generosExtra.set([]);

    this.formulario.reset({
      titulo: '',
      duracion: 0,
      imagen: '',
      genero: [],
      sinopsis: '',
      clasificacion: 'ATP',
      fecha_estreno: null,
      preventa_activa: false,
      precio_preventa: null,
      activa: true,
    });

    this.vistaActual.set('formulario');
  }

  // ================================
  // ABRIR FORMULARIO PARA EDITAR
  // ================================
  abrirEditar(peli: IPelicula) {
    this.modoFormulario.set('editar');
    this.peliculaSeleccionada = peli;
    this.archivoImagen = null;
    this.imagenPreview.set(peli.imagen);
    this.generosExtra.set(peli.genero ?? []);

    this.formulario.setValue({
      titulo: peli.titulo,
      duracion: peli.duracion,
      imagen: peli.imagen,
      genero: [...(peli.genero ?? [])],
      sinopsis: peli.sinopsis,
      clasificacion: peli.clasificacion ?? 'ATP',
      fecha_estreno: peli.fecha_estreno ?? null,
      preventa_activa: peli.preventa_activa ?? false,
      precio_preventa: peli.precio_preventa ?? null,
      activa: peli.activa,
    });

    this.vistaActual.set('formulario');
  }

  volverALista() {
    this.vistaActual.set('lista');
  }

  // ================================
  // GUARDAR PELÍCULA
  // ================================
  async guardarPelicula() {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.mensajes.error('Revisá los campos marcados en rojo.');
      return;
    }

    if (this.modoFormulario() === 'agregar' && !this.archivoImagen) {
      this.mensajes.error('Seleccioná un póster para la película.');
      return;
    }

    this.guardando.set(true);

    const datos = this.formulario.getRawValue();
    let urlImagen = datos.imagen || '';
    const imagenAnterior = this.peliculaSeleccionada?.imagen || '';

    // ---------- SUBIR IMAGEN NUEVA ----------
    if (this.archivoImagen) {
      const url = await this.peliculaS.subirImagen(this.archivoImagen);

      if (!url) {
        this.mensajes.error('No se pudo subir la imagen.');
        this.guardando.set(false);
        return;
      }

      urlImagen = url;
    }

    // ---------- ARMAR OBJETO PELÍCULA ----------
    const pelicula: IPelicula = {
      titulo: datos.titulo!.trim(),
      duracion: datos.duracion!,
      imagen: urlImagen,
      sinopsis: datos.sinopsis!.trim(),
      activa: datos.activa!,
      genero: datos.genero!,
      clasificacion: datos.clasificacion!,
      fecha_estreno: datos.fecha_estreno || null,
      preventa_activa: datos.preventa_activa!,
      // Si no hay preventa, no guardamos precio de preventa
      precio_preventa: datos.preventa_activa ? datos.precio_preventa : null,
    };

    // ---------- AGREGAR ----------
    if (this.modoFormulario() === 'agregar') {
      const resultado = await this.peliculaS.agregarPelicula(pelicula);

      if (resultado) {
        this.mensajes.exito('Película creada.');
        await this.cargarPeliculas();
        this.volverALista();
      } else {
        await this.peliculaS.eliminarImagen(urlImagen);
        this.mensajes.error('No se pudo crear la película.');
      }
    }

    // ---------- EDITAR ----------
    if (this.modoFormulario() === 'editar' && this.peliculaSeleccionada) {
      pelicula.id = this.peliculaSeleccionada.id;

      const resultado = await this.peliculaS.editarPelicula(pelicula);

      if (resultado) {
        if (this.archivoImagen && imagenAnterior) {
          await this.peliculaS.eliminarImagen(imagenAnterior);
        }

        this.mensajes.exito('Cambios guardados.');
        await this.cargarPeliculas();
        this.volverALista();
      } else {
        if (this.archivoImagen) {
          await this.peliculaS.eliminarImagen(urlImagen);
        }
        this.mensajes.error('No se pudieron guardar los cambios.');
      }
    }

    this.guardando.set(false);
  }

  // ================================
  // ACTIVAR / DESACTIVAR
  // ================================
  async toggleEstado(peli: IPelicula) {
    const resultado = await this.peliculaS.cambiarEstado(peli);

    if (resultado) {
      this.mensajes.info(peli.activa ? 'Película oculta de la cartelera.' : 'Película visible en la cartelera.');
      await this.cargarPeliculas();
    }
  }

  // ================================
  // ELIMINAR PELÍCULA
  // ================================
  async eliminar(peli: IPelicula) {
    if (!peli.id) return;

    const confirmado = await this.confirmacion.preguntar(
      'Eliminar película',
      `¿Seguro que querés eliminar "${peli.titulo}"? No se puede deshacer.`,
      'Eliminar',
    );

    if (!confirmado) return;

    const resultado = await this.peliculaS.eliminarPelicula(peli.id);

    if (resultado) {
      if (peli.imagen) {
        await this.peliculaS.eliminarImagen(peli.imagen);
      }

      this.mensajes.exito('Película eliminada.');
      await this.cargarPeliculas();
    } else {
      // La base no deja borrar películas que tienen funciones (on delete restrict)
      this.mensajes.error('No se pudo eliminar. Si tiene funciones cargadas, ocultala en vez de borrarla.');
    }
  }

  // ================================
  // SELECCIONAR IMAGEN
  // ================================
  seleccionarImagen(event: Event) {
    const input = event.target as HTMLInputElement;

    if (!input.files || input.files.length === 0) return;

    const archivo = input.files[0];

    if (!archivo.type.startsWith('image/')) {
      this.mensajes.error('El archivo debe ser una imagen.');
      return;
    }

    this.archivoImagen = archivo;

    const lector = new FileReader();
    lector.onload = () => this.imagenPreview.set(lector.result as string);
    lector.readAsDataURL(archivo);
  }
}
