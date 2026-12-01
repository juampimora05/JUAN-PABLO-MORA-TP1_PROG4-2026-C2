import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import ISala from '../../../interfaces/Sala';
import { SalaService } from '../../../services/sala.service';
import { Mensajes } from '../../../services/mensajes.service';
import { Confirmacion } from '../../../services/confirmacion.service';

import { Icono } from '../../compartidos/icono/icono';
import { MapaButacas } from '../../compartidos/mapa-butacas/mapa-butacas';
import { resumenSala } from '../../../utilidades/plantilla-sala';

@Component({
  selector: 'app-salas-admin',
  imports: [FormsModule, Icono, MapaButacas],
  templateUrl: './salas.html',
  styleUrls: ['./salas.scss'],
})
export class Salas implements OnInit {
  salaS = inject(SalaService);
  mensajes = inject(Mensajes);
  confirmacion = inject(Confirmacion);

  // SIGNALS en lugar de cdr.detectChanges()
  vistaActual = signal<'lista' | 'formulario' | 'mapa'>('lista');
  modoFormulario = signal<'agregar' | 'editar'>('agregar');
  salas = signal<ISala[]>([]);

  // Objeto enlazado con [(ngModel)] en el formulario
  salaActual: ISala = this.getSalaVacia();

  // Todas las salas tienen la misma forma: 532 butacas (ver plantilla-sala.ts)
  readonly resumen = resumenSala();

  ngOnInit() {
    this.cargarSalas();
  }

  async cargarSalas() {
    this.salas.set(await this.salaS.obtenerSalas());
  }

  getSalaVacia(): ISala {
    return {
      nombre: '',
      activa: true,
    };
  }

  verMapa(sala: ISala) {
    this.salaActual = sala;
    this.vistaActual.set('mapa');
  }

  abrirAgregar() {
    this.salaActual = this.getSalaVacia();
    this.modoFormulario.set('agregar');
    this.vistaActual.set('formulario');
  }

  abrirEditar(sala: ISala) {
    this.salaActual = { ...sala };
    this.modoFormulario.set('editar');
    this.vistaActual.set('formulario');
  }

  volverALista() {
    this.vistaActual.set('lista');
  }

  // =====================================
  // GUARDAR SALA
  // =====================================
  async guardarSala(event: Event) {
    event.preventDefault();

    if (!this.salaActual.nombre.trim()) {
      this.mensajes.error('Escribí el nombre de la sala.');
      return;
    }

    const resultado =
      this.modoFormulario() === 'agregar'
        ? await this.salaS.agregarSala(this.salaActual)
        : await this.salaS.editarSala(this.salaActual);

    if (resultado) {
      this.mensajes.exito(this.modoFormulario() === 'agregar' ? 'Sala creada.' : 'Cambios guardados.');
      await this.cargarSalas();
      this.volverALista();
    } else {
      this.mensajes.error('No se pudo guardar la sala.');
    }
  }

  // =====================================
  // ACTIVAR / DESACTIVAR
  // =====================================
  async toggleEstado(sala: ISala) {
    const resultado = await this.salaS.cambiarEstado(sala);

    if (resultado) {
      this.mensajes.info(sala.activa ? 'Sala desactivada.' : 'Sala activada.');
      await this.cargarSalas();
    }
  }

  // =====================================
  // ELIMINAR SALA (ahora con confirmación)
  // =====================================
  async eliminar(sala: ISala) {
    if (!sala.id) return;

    const confirmado = await this.confirmacion.preguntar(
      'Eliminar sala',
      `¿Seguro que querés eliminar "${sala.nombre}"? No se puede deshacer.`,
      'Eliminar',
    );

    if (!confirmado) return;

    const resultado = await this.salaS.eliminarSala(sala.id);

    if (resultado) {
      this.mensajes.exito('Sala eliminada.');
      await this.cargarSalas();
    } else {
      this.mensajes.error('No se pudo eliminar la sala.');
    }
  }
}
