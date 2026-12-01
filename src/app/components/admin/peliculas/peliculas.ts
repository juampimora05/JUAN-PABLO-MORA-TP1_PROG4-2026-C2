import { Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import IPelicula from '../../../interfaces/Pelicula';
import { PeliculaService } from '../../../services/pelicula.service';
import { Mensajes } from '../../../services/mensajes.service';
import { Confirmacion } from '../../../services/confirmacion.service';
import { ErrorCampo } from '../../compartidos/error-campo/error-campo';

import { Icono } from '../../compartidos/icono/icono';

@Component({
  selector: 'app-peliculas-admin',
  imports: [ReactiveFormsModule, ErrorCampo, Icono],
  templateUrl: './peliculas.html',
  styleUrls: ['./peliculas.scss'],
})
export class Peliculas implements OnInit {
  peliculaS = inject(PeliculaService);
  mensajes = inject(Mensajes);
  confirmacion = inject(Confirmacion);

  // SIGNALS: cuando cambian, Angular vuelve a dibujar la pantalla solo.
  // Por eso ya no hace falta cdr.detectChanges().
  vistaActual = signal<'lista' | 'formulario'>('lista');
  modoFormulario = signal<'agregar' | 'editar'>('agregar');
  peliculas = signal<IPelicula[]>([]);
  imagenPreview = signal<string | null>(null);
  guardando = signal(false);

  peliculaSeleccionada: IPelicula | null = null;

  // Archivo que selecciona el administrador
  archivoImagen: File | null = null;

  formulario = new FormGroup({
    titulo: new FormControl('', Validators.required),
    duracion: new FormControl(0, [Validators.required, Validators.min(1), Validators.max(400)]),
    imagen: new FormControl(''),
    genero: new FormControl('', Validators.required),
    sinopsis: new FormControl('', [Validators.required, Validators.minLength(10)]),
    activa: new FormControl(true),
  });

  ngOnInit() {
    this.cargarPeliculas();
  }

  // ================================
  // CARGAR PELÍCULAS
  // ================================
  async cargarPeliculas() {
    this.peliculas.set(await this.peliculaS.obtenerPeliculas());
  }

  // ================================
  // ABRIR FORMULARIO PARA AGREGAR
  // ================================
  abrirAgregar() {
    this.modoFormulario.set('agregar');
    this.peliculaSeleccionada = null;
    this.archivoImagen = null;
    this.imagenPreview.set(null);

    this.formulario.reset({
      titulo: '',
      duracion: 0,
      imagen: '',
      genero: '',
      sinopsis: '',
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

    // Al principio no seleccionó ninguna imagen nueva
    this.archivoImagen = null;

    // Mostramos la imagen actual
    this.imagenPreview.set(peli.imagen);

    this.formulario.setValue({
      titulo: peli.titulo,
      duracion: peli.duracion,
      imagen: peli.imagen,
      genero: peli.genero.join(', '),
      sinopsis: peli.sinopsis,
      activa: peli.activa,
    });

    this.vistaActual.set('formulario');
  }

  // ================================
  // VOLVER A LA LISTA
  // ================================
  volverALista() {
    this.vistaActual.set('lista');
  }

  // ================================
  // GUARDAR PELÍCULA
  // ================================
  async guardarPelicula() {
    if (this.formulario.invalid) {
      // Muestra los mensajes de error de todos los campos
      this.formulario.markAllAsTouched();
      return;
    }

    // Si estamos agregando, obligamos a seleccionar una imagen
    if (this.modoFormulario() === 'agregar' && !this.archivoImagen) {
      this.mensajes.error('Seleccioná un póster para la película.');
      return;
    }

    this.guardando.set(true);

    const datos = this.formulario.value;
    let urlImagen = datos.imagen || '';

    // Guardamos la imagen anterior por si estamos editando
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
      titulo: datos.titulo!,
      duracion: datos.duracion!,
      imagen: urlImagen,
      sinopsis: datos.sinopsis!,
      activa: datos.activa!,
      genero: datos.genero!
        .split(',')
        .map((genero) => genero.trim())
        .filter((genero) => genero !== ''),
    };

    // ---------- AGREGAR ----------
    if (this.modoFormulario() === 'agregar') {
      const resultado = await this.peliculaS.agregarPelicula(pelicula);

      if (resultado) {
        this.mensajes.exito('Película creada.');
        await this.cargarPeliculas();
        this.volverALista();
      } else {
        // Si falló, borramos la imagen para no dejarla abandonada en Storage
        await this.peliculaS.eliminarImagen(urlImagen);
        this.mensajes.error('No se pudo crear la película.');
      }
    }

    // ---------- EDITAR ----------
    if (this.modoFormulario() === 'editar' && this.peliculaSeleccionada) {
      pelicula.id = this.peliculaSeleccionada.id;

      const resultado = await this.peliculaS.editarPelicula(pelicula);

      if (resultado) {
        // Si se cambió la imagen, la anterior ya no se usa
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

    // Diálogo propio en lugar de confirm()
    const confirmado = await this.confirmacion.preguntar(
      'Eliminar película',
      `¿Seguro que querés eliminar "${peli.titulo}"? No se puede deshacer.`,
      'Eliminar',
    );

    if (!confirmado) return;

    const resultado = await this.peliculaS.eliminarPelicula(peli.id);

    if (resultado) {
      // Si la película se eliminó, eliminamos también su póster
      if (peli.imagen) {
        await this.peliculaS.eliminarImagen(peli.imagen);
      }

      this.mensajes.exito('Película eliminada.');
      await this.cargarPeliculas();
    } else {
      this.mensajes.error('No se pudo eliminar la película.');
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

    // Vista previa
    const lector = new FileReader();
    lector.onload = () => this.imagenPreview.set(lector.result as string);
    lector.readAsDataURL(archivo);
  }
}
