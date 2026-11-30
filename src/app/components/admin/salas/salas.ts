import {
  Component,
  inject,
  OnInit,
  ChangeDetectorRef
} from '@angular/core';

import { FormsModule } from '@angular/forms';

import ISala from '../../../interfaces/Sala';
import { SalaService } from '../../../services/sala.service';


@Component({
  selector: 'app-salas-admin',
  imports: [FormsModule],
  templateUrl: './salas.html',
  styleUrls: ['./salas.scss']
})
export class Salas implements OnInit {

  salaS = inject(SalaService);

  cdr = inject(ChangeDetectorRef);


  vistaActual: 'lista' | 'formulario' = 'lista';

  modoFormulario: 'agregar' | 'editar' = 'agregar';


  salas: ISala[] = [];


  salaActual: ISala =
    this.getSalaVacia();


  // =====================================
  // AL INICIAR
  // =====================================

  ngOnInit() {

    this.cargarSalas();

  }


  // =====================================
  // CARGAR SALAS
  // =====================================

  async cargarSalas() {

    this.salas =
      await this.salaS.obtenerSalas();

    this.cdr.detectChanges();

  }


  // =====================================
  // SALA VACÍA
  // =====================================

  getSalaVacia(): ISala {

    return {
      nombre: '',
      filas: 0,
      columnas: 0,
      activa: true
    };

  }


  // =====================================
  // CAPACIDAD
  // =====================================

  get capacidadEstimada(): number {

    const filas =
      this.salaActual.filas || 0;

    const columnas =
      this.salaActual.columnas || 0;


    return filas * columnas;

  }


  // =====================================
  // ABRIR AGREGAR
  // =====================================

  abrirAgregar() {

    this.salaActual =
      this.getSalaVacia();

    this.modoFormulario =
      'agregar';

    this.vistaActual =
      'formulario';

    this.cdr.detectChanges();

  }


  // =====================================
  // ABRIR EDITAR
  // =====================================

  abrirEditar(sala: ISala) {

    this.salaActual = {
      ...sala
    };

    this.modoFormulario =
      'editar';

    this.vistaActual =
      'formulario';

    this.cdr.detectChanges();

  }


  // =====================================
  // VOLVER A LISTA
  // =====================================

  volverALista() {

    this.vistaActual =
      'lista';

    this.cdr.detectChanges();

  }


  // =====================================
  // GUARDAR SALA
  // =====================================

  async guardarSala(event: Event) {

    event.preventDefault();


    if (
      !this.salaActual.nombre ||
      this.salaActual.filas <= 0 ||
      this.salaActual.columnas <= 0
    ) {

      console.log(
        'Complete correctamente los datos'
      );

      return;
    }


    // ===================================
    // AGREGAR
    // ===================================

    if (this.modoFormulario === 'agregar') {

      const resultado =
        await this.salaS.agregarSala(
          this.salaActual
        );


      if (resultado) {

        this.salas =
          await this.salaS.obtenerSalas();

        this.vistaActual =
          'lista';

        this.cdr.detectChanges();

      }


      return;
    }


    // ===================================
    // EDITAR
    // ===================================

    if (
      this.modoFormulario === 'editar' &&
      this.salaActual.id
    ) {

      const resultado =
        await this.salaS.editarSala(
          this.salaActual
        );


      if (resultado) {

        this.salas =
          await this.salaS.obtenerSalas();

        this.vistaActual =
          'lista';

        this.cdr.detectChanges();

      }

    }

  }


  // =====================================
  // ACTIVAR / DESACTIVAR
  // =====================================

  async toggleEstado(sala: ISala) {

    const resultado =
      await this.salaS.cambiarEstado(
        sala
      );


    if (resultado) {

      this.salas =
        await this.salaS.obtenerSalas();

      this.cdr.detectChanges();

    }

  }


  // =====================================
  // ELIMINAR SALA
  // =====================================

  async eliminar(sala: ISala) {

    if (!sala.id) {
      return;
    }


    // TEMPORAL:
    // después reemplazaremos esto
    // por un modal de confirmación.
    const resultado =
      await this.salaS.eliminarSala(
        sala.id
      );


    if (resultado) {

      this.salas =
        await this.salaS.obtenerSalas();

      this.cdr.detectChanges();

    }

  }

}