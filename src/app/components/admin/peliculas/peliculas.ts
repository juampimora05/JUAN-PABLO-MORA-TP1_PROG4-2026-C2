import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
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


  formulario = new FormGroup({

    titulo: new FormControl('', Validators.required),

    duracion: new FormControl(0, [
      Validators.required,
      Validators.min(1)
    ]),

    imagen: new FormControl('', Validators.required),

    genero: new FormControl('', Validators.required),

    sinopsis: new FormControl('', Validators.required),

    activa: new FormControl(true)

  });


  ngOnInit() {
    this.cargarPeliculas();
  }


  async cargarPeliculas() {

    this.peliculas =
      await this.peliculaS.obtenerPeliculas();

  }


  abrirAgregar() {

    this.modoFormulario = 'agregar';

    this.peliculaSeleccionada = null;

    this.formulario.reset({
      titulo: '',
      duracion: 0,
      imagen: '',
      genero: '',
      sinopsis: '',
      activa: true
    });

    this.vistaActual = 'formulario';

  }


  abrirEditar(peli: IPelicula) {

    this.modoFormulario = 'editar';

    this.peliculaSeleccionada = peli;


    this.formulario.setValue({

      titulo: peli.titulo,

      duracion: peli.duracion,

      imagen: peli.imagen,

      genero: peli.genero.join(', '),

      sinopsis: peli.sinopsis,

      activa: peli.activa

    });


    this.vistaActual = 'formulario';

  }


  volverALista() {
    console.log('VOLVIENDO A LISTA');
    this.vistaActual = 'lista';
    this.cdr.detectChanges();

  }


  async guardarPelicula() {

    console.log('ENTRÓ A guardarPelicula');

    if (this.formulario.valid) {

      const datos = this.formulario.value;

      const pelicula: IPelicula = {

        titulo: datos.titulo!,

        duracion: datos.duracion!,

        imagen: datos.imagen!,

        sinopsis: datos.sinopsis!,

        activa: datos.activa!,

        genero: datos.genero!
          .split(',')
          .map(genero => genero.trim())

      };


      // AGREGAR
      if (this.modoFormulario === 'agregar') {

        const resultado =
          await this.peliculaS.agregarPelicula(pelicula);

        if (resultado) {

          await this.cargarPeliculas();

          this.volverALista();

        }

      }


      // EDITAR
      if (
        this.modoFormulario === 'editar' &&
        this.peliculaSeleccionada
      ) {

        pelicula.id =
          this.peliculaSeleccionada.id;

        const resultado =
          await this.peliculaS.editarPelicula(pelicula);

        if (resultado) {

          await this.cargarPeliculas();

          this.volverALista();

        }

      }

    }

  }


  async toggleEstado(peli: IPelicula) {

    const resultado =
      await this.peliculaS.cambiarEstado(peli);


    if (resultado) {

      await this.cargarPeliculas();

    }

  }


  async eliminar(peli: IPelicula) {

    if (!peli.id) {
      return;
    }


    const confirmacion =
      confirm(`¿Eliminar ${peli.titulo}?`);


    if (confirmacion) {

      const resultado =
        await this.peliculaS.eliminarPelicula(peli.id);


      if (resultado) {

        await this.cargarPeliculas();

      }

    }

  }

}