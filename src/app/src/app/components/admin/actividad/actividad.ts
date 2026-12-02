import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';

import { ILog, ReporteService } from '../../../services/reporte.service';
import { SelectorFecha } from '../../compartidos/selector-fecha/selector-fecha';
import { Icono } from '../../compartidos/icono/icono';
import { hoyTexto } from '../../../utilidades/fechas';

/*
  LOG DE ACTIVIDAD (A7)
  Lo llenan triggers de la base: nadie lo escribe desde Angular, así no se puede "olvidar"
  registrar algo ni falsificarlo. Acá solo se lee, con filtros y de a 25 filas.
*/
@Component({
  imports: [ReactiveFormsModule, DatePipe, SelectorFecha, Icono],
  selector: 'app-actividad',
  templateUrl: './actividad.html',
  styleUrl: './actividad.scss',
})
export class Actividad implements OnInit {
  private reporteS = inject(ReporteService);

  hoy = hoyTexto();

  // Acciones que registran los triggers (para el filtro)
  readonly acciones = [
    'Creó función', 'Canceló función', 'Eliminó función', 'Modificó precio de función',
    'Creó producto', 'Modificó precio de producto', 'Creó combo', 'Modificó precio de combo',
    'Validó entrada', 'Entregó candy', 'Canceló compra',
    'Creó cupón', 'Cambió porcentaje de cupón', 'Activó cupón', 'Desactivó cupón', 'Eliminó cupón',
    'Creó recompensa', 'Cambió costo de recompensa', 'Activó recompensa', 'Desactivó recompensa', 'Eliminó recompensa',
    'Aceptó propuesta', 'Rechazó propuesta',
    'Cambió rol', 'Creó rol', 'Cambió permisos de rol', 'Eliminó rol',
  ];

  filtros = new FormGroup({
    accion: new FormControl('', { nonNullable: true }),
    desde: new FormControl('', { nonNullable: true }),
    hasta: new FormControl('', { nonNullable: true }),
  });

  cargando = signal(true);
  filas = signal<ILog[]>([]);
  total = signal(0);
  pagina = signal(0);
  readonly porPagina = 25;

  totalPaginas = computed(() => Math.max(1, Math.ceil(this.total() / this.porPagina)));

  async ngOnInit() {
    await this.cargar();
  }

  async filtrar() {
    this.pagina.set(0);
    await this.cargar();
  }

  async limpiar() {
    this.filtros.reset();
    await this.filtrar();
  }

  async irA(pagina: number) {
    this.pagina.set(pagina);
    await this.cargar();
  }

  private async cargar() {
    this.cargando.set(true);
    const { accion, desde, hasta } = this.filtros.getRawValue();
    const resultado = await this.reporteS.actividad(this.pagina(), accion, desde, hasta);
    this.filas.set(resultado.filas);
    this.total.set(resultado.total);
    this.cargando.set(false);
  }

  // Color de la etiqueta según el tipo de acción
  tipo(accion: string) {
    if (/Cancel|Elimin|Rechaz|Desactiv/.test(accion)) return 'peligro';
    if (/Valid|Entreg/.test(accion)) return 'exito';
    if (/precio|porcentaje|costo|rol|permisos/i.test(accion)) return 'dorada';
    return 'neutra';
  }
}
