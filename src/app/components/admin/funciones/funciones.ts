import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import IFuncion, { Formato, Idioma } from '../../../interfaces/Funcion';
import IPelicula from '../../../interfaces/Pelicula';
import { FuncionService, IOcupacion } from '../../../services/funcion.service';
import { PeliculaService } from '../../../services/pelicula.service';
import { Mensajes } from '../../../services/mensajes.service';
import { Confirmacion } from '../../../services/confirmacion.service';
import { Icono } from '../../compartidos/icono/icono';
import { ErrorCampo } from '../../compartidos/error-campo/error-campo';
import { ProgramarFunciones } from './programar-funciones/programar-funciones';
import { aTexto, inicioDeSemana, sumarDias } from '../../../utilidades/fechas';
import { resumenSala } from '../../../utilidades/plantilla-sala';

interface IDiaConFunciones {
  fecha: Date;
  funciones: IFuncion[];
}

@Component({
  imports: [ReactiveFormsModule, DatePipe, CurrencyPipe, Icono, ErrorCampo, ProgramarFunciones],
  selector: 'app-funciones',
  styleUrl: './funciones.scss',
  templateUrl: './funciones.html',
})
export class Funciones implements OnInit {
  private funcionS = inject(FuncionService);
  private peliculaS = inject(PeliculaService);
  private mensajes = inject(Mensajes);
  private confirmacion = inject(Confirmacion);

  readonly capacidad = resumenSala().total;
  readonly formatos: Formato[] = ['2D', '3D', '4D', '5D'];
  readonly idiomas: Idioma[] = ['Castellano', 'Subtitulada'];

  vista = signal<'lista' | 'programar' | 'editar'>('lista');
  semana = signal(inicioDeSemana(new Date())); // lunes de la semana que se muestra
  funciones = signal<IFuncion[]>([]);
  ocupacion = signal(new Map<number, IOcupacion>());
  peliculas = signal<IPelicula[]>([]);
  filtroPelicula = signal<number | null>(null);
  mostrarCanceladas = signal(false);
  cargando = signal(false);

  finDeSemana = computed(() => sumarDias(this.semana(), 6));

  // Los 7 días de la semana, cada uno con sus funciones (ya filtradas)
  dias = computed<IDiaConFunciones[]>(() => {
    const filtro = this.filtroPelicula();
    const verCanceladas = this.mostrarCanceladas();

    const visibles = this.funciones().filter(
      (f) => (filtro === null || f.pelicula_id === filtro) && (verCanceladas || !f.cancelada),
    );

    return Array.from({ length: 7 }, (_, i) => {
      const fecha = sumarDias(this.semana(), i);
      const clave = aTexto(fecha);
      return {
        fecha,
        funciones: visibles.filter((f) => aTexto(new Date(f.inicio)) === clave),
      };
    });
  });

  totalSemana = computed(() => this.dias().reduce((total, d) => total + d.funciones.length, 0));

  // ---------- Edición de una función ----------
  funcionEditada: IFuncion | null = null;

  formEditar = new FormGroup({
    formato: new FormControl<Formato>('2D', { nonNullable: true }),
    idioma: new FormControl<Idioma>('Castellano', { nonNullable: true }),
    precio: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
    precio_vip: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
  });

  async ngOnInit() {
    this.peliculas.set(await this.peliculaS.obtenerPeliculas());
    await this.cargar();
  }

  async cargar() {
    this.cargando.set(true);

    const funciones = await this.funcionS.obtenerFunciones(this.semana(), sumarDias(this.semana(), 7));
    this.funciones.set(funciones);
    this.ocupacion.set(await this.funcionS.obtenerOcupacion(funciones.map((f) => f.id!)));

    this.cargando.set(false);
  }

  // ---------- Navegación por semanas ----------
  cambiarSemana(cantidad: number) {
    this.semana.update((lunes) => sumarDias(lunes, cantidad * 7));
    this.cargar();
  }

  irAHoy() {
    this.semana.set(inicioDeSemana(new Date()));
    this.cargar();
  }

  filtrar(evento: Event) {
    const valor = (evento.target as HTMLSelectElement).value;
    this.filtroPelicula.set(valor ? Number(valor) : null);
  }

  esHoy(fecha: Date) {
    return aTexto(fecha) === aTexto(new Date());
  }

  ocupacionDe(funcion: IFuncion): IOcupacion {
    return this.ocupacion().get(funcion.id!) ?? { vendidas: 0, reservadas: 0, en_espera: 0 };
  }

  vendidasDe(funcion: IFuncion) {
    return this.ocupacionDe(funcion).vendidas;
  }

  yaPaso(funcion: IFuncion) {
    return new Date(funcion.inicio) < new Date();
  }

  // ---------- Programar ----------
  abrirProgramar() {
    this.vista.set('programar');
  }

  async alTerminarProgramacion() {
    this.vista.set('lista');
    await this.cargar();
  }

  // ---------- Editar ----------
  abrirEditar(funcion: IFuncion) {
    this.funcionEditada = funcion;
    this.formEditar.setValue({
      formato: funcion.formato,
      idioma: funcion.idioma,
      precio: funcion.precio,
      precio_vip: funcion.precio_vip,
    });
    this.vista.set('editar');
  }

  async guardarEdicion() {
    if (this.formEditar.invalid || !this.funcionEditada) {
      this.formEditar.markAllAsTouched();
      return;
    }

    const datos = this.formEditar.getRawValue();
    const ok = await this.funcionS.editar(this.funcionEditada.id!, {
      formato: datos.formato,
      idioma: datos.idioma,
      precio: datos.precio!,
      precio_vip: datos.precio_vip!,
    });

    if (ok) {
      this.mensajes.exito('Función actualizada.');
      this.vista.set('lista');
      await this.cargar();
    } else {
      this.mensajes.error('No se pudo actualizar la función.');
    }
  }

  // ---------- Cancelar / eliminar ----------
  async cancelar(funcion: IFuncion) {
    const ocupacion = this.ocupacionDe(funcion);
    const vendidas = ocupacion.vendidas;

    // El mensaje cambia si hay entradas vendidas: todo vuelve como crédito
    const mensaje =
      vendidas > 0
        ? `"${funcion.peliculas?.titulo}" tiene ${vendidas} butacas vendidas. Todas las compras (entradas y candy) vuelven como crédito, ` +
          `se liberan las butacas y cada comprador recibe un aviso para reubicarse.` +
          (ocupacion.en_espera > 0 ? ` También se avisa a las ${ocupacion.en_espera} personas en lista de espera.` : '')
        : `Se cancela "${funcion.peliculas?.titulo}" y la sala queda libre en ese horario.`;

    const ok = await this.confirmacion.preguntar('Cancelar función', mensaje, 'Cancelar función');
    if (!ok) return;

    const resultado = await this.funcionS.cancelar(funcion.id!);

    if (!resultado) {
      this.mensajes.error('No se pudo cancelar la función. No se modificó ninguna compra.');
      return;
    }

    if (resultado.compras === 0) {
      this.mensajes.exito('Función cancelada. La sala quedó libre.');
    } else {
      const monto = resultado.acreditado.toLocaleString('es-AR');
      let texto = `Función cancelada: ${resultado.compras} compras reintegradas ($ ${monto} en crédito).`;
      if (resultado.anonimas > 0) texto += ` ${resultado.anonimas} fueron de invitados: contactalos por email.`;
      this.mensajes.exito(texto);
    }
    await this.cargar();
  }

  async eliminar(funcion: IFuncion) {
    const ok = await this.confirmacion.preguntar(
      'Eliminar función',
      'La función se borra definitivamente. Solo se puede si no tiene entradas vendidas.',
      'Eliminar',
    );
    if (!ok) return;

    if (await this.funcionS.eliminar(funcion.id!)) {
      this.mensajes.exito('Función eliminada.');
      await this.cargar();
    } else {
      this.mensajes.error('No se puede eliminar: la función tiene entradas vendidas.');
    }
  }
}
