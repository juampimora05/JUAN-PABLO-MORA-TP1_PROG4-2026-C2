import {
  Component,
  inject,
  OnInit,
  ChangeDetectorRef
} from '@angular/core';

import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import IPelicula from '../../../interfaces/Pelicula';
import { PeliculaService } from '../../../services/pelicula.service';


@Component({
  selector: 'app-peliculas-admin',
  imports: [ReactiveFormsModule],
  templateUrl: './peliculas.html',
  styleUrls: ['./peliculas.scss']
})
export class Peliculas implements OnInit {

  peliculaS = inject(PeliculaService);

  cdr = inject(ChangeDetectorRef);


  vistaActual: 'lista' | 'formulario' = 'lista';

  modoFormulario: 'agregar' | 'editar' = 'agregar';


  peliculas: IPelicula[] = [];

  peliculaSeleccionada: IPelicula | null = null;


  // Archivo que selecciona el administrador
  archivoImagen: File | null = null;

  // Imagen que mostramos como vista previa
  imagenPreview: string | null = null;


  formulario = new FormGroup({

    titulo: new FormControl(
      '',
      Validators.required
    ),

    duracion: new FormControl(
      0,
      [
        Validators.required,
        Validators.min(1)
      ]
    ),

    imagen: new FormControl(''),

    genero: new FormControl(
      '',
      Validators.required
    ),

    sinopsis: new FormControl(
      '',
      Validators.required
    ),

    activa: new FormControl(true)

  });


  // ================================
  // AL ENTRAR AL COMPONENTE
  // ================================

  ngOnInit() {

    this.cargarPeliculas();

  }


  // ================================
  // CARGAR PELÍCULAS
  // ================================

  async cargarPeliculas() {

    this.peliculas =
      await this.peliculaS.obtenerPeliculas();


    this.cdr.detectChanges();

  }


  // ================================
  // ABRIR FORMULARIO PARA AGREGAR
  // ================================

  abrirAgregar() {

    this.modoFormulario = 'agregar';

    this.peliculaSeleccionada = null;

    this.archivoImagen = null;

    this.imagenPreview = null;


    this.formulario.reset({

      titulo: '',

      duracion: 0,

      imagen: '',

      genero: '',

      sinopsis: '',

      activa: true

    });


    this.vistaActual = 'formulario';

    this.cdr.detectChanges();

  }


  // ================================
  // ABRIR FORMULARIO PARA EDITAR
  // ================================

  abrirEditar(peli: IPelicula) {

    this.modoFormulario = 'editar';

    this.peliculaSeleccionada = peli;


    // Al principio no seleccionó
    // ninguna imagen nueva
    this.archivoImagen = null;


    // Mostramos la imagen actual
    this.imagenPreview = peli.imagen;


    this.formulario.setValue({

      titulo: peli.titulo,

      duracion: peli.duracion,

      imagen: peli.imagen,

      genero: peli.genero.join(', '),

      sinopsis: peli.sinopsis,

      activa: peli.activa

    });


    this.vistaActual = 'formulario';

    this.cdr.detectChanges();

  }


  // ================================
  // VOLVER A LA LISTA
  // ================================

  volverALista() {

    this.vistaActual = 'lista';

    this.cdr.detectChanges();

  }


  // ================================
  // GUARDAR PELÍCULA
  // ================================

  async guardarPelicula() {

    // Primero verificamos
    // que el formulario sea válido
    if (!this.formulario.valid) {
      return;
    }


    // Si estamos agregando,
    // obligamos a seleccionar una imagen
    if (
      this.modoFormulario === 'agregar' &&
      !this.archivoImagen
    ) {

      console.log(
        'Debe seleccionar una imagen'
      );

      return;
    }


    const datos =
      this.formulario.value;


    // Imagen que vamos a guardar
    let urlImagen =
      datos.imagen || '';


    // Guardamos la imagen anterior
    // por si estamos editando
    const imagenAnterior =
      this.peliculaSeleccionada?.imagen || '';


    // ================================
    // SUBIR IMAGEN NUEVA
    // ================================

    if (this.archivoImagen) {

      const url =
        await this.peliculaS.subirImagen(
          this.archivoImagen
        );


      if (!url) {
        return;
      }


      urlImagen = url;

    }


    // ================================
    // ARMAR OBJETO PELÍCULA
    // ================================

    const pelicula: IPelicula = {

      titulo: datos.titulo!,

      duracion: datos.duracion!,

      imagen: urlImagen,

      sinopsis: datos.sinopsis!,

      activa: datos.activa!,

      genero: datos.genero!
        .split(',')
        .map(genero => genero.trim())

    };


    // ================================
    // AGREGAR PELÍCULA
    // ================================

    if (this.modoFormulario === 'agregar') {

      const resultado =
        await this.peliculaS.agregarPelicula(
          pelicula
        );


      // Si la imagen se subió,
      // pero falló la creación de la película,
      // eliminamos la imagen para no dejarla
      // abandonada en Storage.
      if (!resultado && urlImagen) {

        await this.peliculaS.eliminarImagen(
          urlImagen
        );

      }


      if (resultado) {

        await this.cargarPeliculas();

        this.volverALista();

      }

    }


    // ================================
    // EDITAR PELÍCULA
    // ================================

    if (
      this.modoFormulario === 'editar' &&
      this.peliculaSeleccionada
    ) {

      pelicula.id =
        this.peliculaSeleccionada.id;


      const resultado =
        await this.peliculaS.editarPelicula(
          pelicula
        );


      // Si seleccionamos una imagen nueva
      // pero falló el UPDATE,
      // eliminamos esa nueva imagen.
      if (
        !resultado &&
        this.archivoImagen
      ) {

        await this.peliculaS.eliminarImagen(
          urlImagen
        );

      }


      if (resultado) {

        // Si seleccionamos una imagen nueva,
        // la anterior ya no se utiliza.
        if (
          this.archivoImagen &&
          imagenAnterior
        ) {

          await this.peliculaS.eliminarImagen(
            imagenAnterior
          );

        }


        await this.cargarPeliculas();

        this.volverALista();

      }

    }

  }


  // ================================
  // ACTIVAR / DESACTIVAR
  // ================================

  async toggleEstado(peli: IPelicula) {

    const resultado =
      await this.peliculaS.cambiarEstado(
        peli
      );


    if (resultado) {

      await this.cargarPeliculas();

    }

  }


  // ================================
  // ELIMINAR PELÍCULA
  // ================================

  async eliminar(peli: IPelicula) {

    if (!peli.id) {
      return;
    }


    const confirmacion =
      confirm(
        `¿Eliminar ${peli.titulo}?`
      );


    if (!confirmacion) {
      return;
    }


    // Primero eliminamos la película
    // de la tabla
    const resultado =
      await this.peliculaS.eliminarPelicula(
        peli.id
      );


    if (resultado) {

      // Si la película se eliminó,
      // eliminamos también su póster
      if (peli.imagen) {

        await this.peliculaS.eliminarImagen(
          peli.imagen
        );

      }


      await this.cargarPeliculas();

    }

  }


  // ================================
  // SELECCIONAR IMAGEN
  // ================================

  seleccionarImagen(event: Event) {

    const input =
      event.target as HTMLInputElement;


    if (
      input.files &&
      input.files.length > 0
    ) {

      const archivo =
        input.files[0];


      // Verificamos que sea una imagen
      if (!archivo.type.startsWith('image/')) {

        console.log(
          'El archivo debe ser una imagen'
        );

        return;
      }


      // Guardamos el archivo
      this.archivoImagen =
        archivo;


      // Creamos la vista previa
      const lector =
        new FileReader();


      lector.onload = () => {

        this.imagenPreview =
          lector.result as string;


        this.cdr.detectChanges();

      };


      lector.readAsDataURL(
        archivo
      );

    }

  }

}