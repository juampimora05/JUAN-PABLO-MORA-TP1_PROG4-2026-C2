import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';

import { IDiaFacturacion, IPeliculaVista, IProductoVendido, ReporteService } from '../../../services/reporte.service';
import { ReporteExportarService } from '../../../services/reporte-exportar.service';
import { Mensajes } from '../../../services/mensajes.service';
import { GraficoBarras, IBarra } from '../../compartidos/grafico-barras/grafico-barras';
import { SelectorFecha } from '../../compartidos/selector-fecha/selector-fecha';
import { Icono } from '../../compartidos/icono/icono';
import { rangoDeFechas } from '../../../validadores/validadores';
import { aTexto, desdeTexto, hoyTexto, inicioDeSemana, sumarDias } from '../../../utilidades/fechas';

type Periodo = 'semana' | 'mes';

/*
  REPORTES (A3-A6)
  - Facturación y entradas por día en un rango (con gráfico y tabla).
  - Exportar a PDF y Excel.
  - Películas más vistas por semana o por mes (se navega con flechas).
  - Productos del candy más vendidos en el rango.
*/
@Component({
  imports: [ReactiveFormsModule, CurrencyPipe, DatePipe, GraficoBarras, SelectorFecha, Icono],
  selector: 'app-reportes',
  templateUrl: './reportes.html',
  styleUrl: './reportes.scss',
})
export class Reportes implements OnInit {
  private reporteS = inject(ReporteService);
  private exportarS = inject(ReporteExportarService);
  private mensajes = inject(Mensajes);

  hoy = hoyTexto();

  // ---------- Rango del reporte ----------
  rango = new FormGroup(
    {
      desde: new FormControl(aTexto(sumarDias(new Date(), -13)), { nonNullable: true }),
      hasta: new FormControl(hoyTexto(), { nonNullable: true }),
    },
    { validators: rangoDeFechas('desde', 'hasta', 92) },
  );

  readonly atajos = [
    { texto: 'Últimos 7 días', dias: 7 },
    { texto: 'Últimos 14 días', dias: 14 },
    { texto: 'Últimos 30 días', dias: 30 },
  ];

  cargando = signal(true);
  exportando = signal<'pdf' | 'excel' | null>(null);
  dias = signal<IDiaFacturacion[]>([]);
  productos = signal<IProductoVendido[]>([]);

  // Rango que se está mostrando (el del formulario puede estar a medio editar)
  desde = signal(this.rango.controls.desde.value);
  hasta = signal(this.rango.controls.hasta.value);

  totales = computed(() => {
    const t = this.dias().reduce(
      (acc, d) => ({
        compras: acc.compras + d.compras,
        entradas: acc.entradas + d.entradas,
        productos: acc.productos + d.productos,
        facturado: acc.facturado + d.facturado,
      }),
      { compras: 0, entradas: 0, productos: 0, facturado: 0 },
    );
    return { ...t, ticketPromedio: t.compras ? t.facturado / t.compras : 0 };
  });

  barrasDias = computed<IBarra[]>(() =>
    this.dias().map((d) => {
      const fecha = desdeTexto(d.dia);
      return {
        etiqueta: `${fecha.getDate()}/${fecha.getMonth() + 1}`,
        valor: d.facturado,
        detalle: `${fecha.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })}: $ ${Math.round(d.facturado).toLocaleString('es-AR')} · ${d.entradas} entradas`,
      };
    }),
  );

  barrasProductos = computed<IBarra[]>(() =>
    this.productos().map((p) => ({
      etiqueta: p.producto,
      valor: p.unidades,
      parte: p.sueltos,
      detalle: `${p.sueltos} sueltos y ${p.en_combos} en combos`,
    })),
  );

  // ---------- Películas más vistas por semana / mes ----------
  periodo = signal<Periodo>('semana');
  referencia = signal(new Date()); // una fecha dentro del período que se muestra
  peliculas = signal<IPeliculaVista[]>([]);

  rangoPeriodo = computed(() => {
    const ref = this.referencia();
    if (this.periodo() === 'semana') {
      const lunes = inicioDeSemana(ref);
      return { desde: lunes, hasta: sumarDias(lunes, 6) };
    }
    return { desde: new Date(ref.getFullYear(), ref.getMonth(), 1), hasta: new Date(ref.getFullYear(), ref.getMonth() + 1, 0) };
  });

  tituloPeriodo = computed(() => {
    const { desde, hasta } = this.rangoPeriodo();
    if (this.periodo() === 'mes') {
      const texto = desde.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' });
      return texto.charAt(0).toUpperCase() + texto.slice(1);
    }
    const corto = (f: Date) => f.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' });
    return `Semana del ${corto(desde)} al ${corto(hasta)}`;
  });

  barrasPeliculas = computed<IBarra[]>(() => this.peliculas().map((p) => ({ etiqueta: p.titulo, valor: p.entradas })));

  async ngOnInit() {
    await Promise.all([this.consultar(), this.cargarPeliculas()]);
  }

  // =====================================================
  // RANGO
  // =====================================================
  usarAtajo(dias: number) {
    this.rango.setValue({ desde: aTexto(sumarDias(new Date(), -(dias - 1))), hasta: hoyTexto() });
    this.consultar();
  }

  async consultar() {
    if (this.rango.invalid) {
      this.rango.markAllAsTouched();
      return;
    }
    const { desde, hasta } = this.rango.getRawValue();
    this.desde.set(desde);
    this.hasta.set(hasta);

    this.cargando.set(true);
    const [dias, productos] = await Promise.all([
      this.reporteS.facturacion(desde, hasta),
      this.reporteS.productosMasVendidos(desde, hasta),
    ]);
    this.dias.set(dias);
    this.productos.set(productos);
    this.cargando.set(false);
  }

  // =====================================================
  // PELÍCULAS MÁS VISTAS
  // =====================================================
  cambiarPeriodo(periodo: Periodo) {
    this.periodo.set(periodo);
    this.referencia.set(new Date());
    this.cargarPeliculas();
  }

  moverPeriodo(paso: number) {
    const ref = this.referencia();
    this.referencia.set(
      this.periodo() === 'semana' ? sumarDias(ref, paso * 7) : new Date(ref.getFullYear(), ref.getMonth() + paso, 1),
    );
    this.cargarPeliculas();
  }

  esPeriodoActual = computed(() => {
    const { desde, hasta } = this.rangoPeriodo();
    const hoy = desdeTexto(this.hoy);
    return hoy >= desde && hoy <= hasta;
  });

  private async cargarPeliculas() {
    const { desde, hasta } = this.rangoPeriodo();
    this.peliculas.set(await this.reporteS.peliculasMasVistas(aTexto(desde), aTexto(hasta)));
  }

  // =====================================================
  // EXPORTAR (A4): incluye las películas del período elegido arriba
  // =====================================================
  async exportar(formato: 'pdf' | 'excel') {
    this.exportando.set(formato);
    try {
      const datos = {
        desde: this.desde(),
        hasta: this.hasta(),
        dias: this.dias(),
        // En el archivo, las más vistas corresponden al mismo rango del reporte
        peliculas: await this.reporteS.peliculasMasVistas(this.desde(), this.hasta()),
        productos: this.productos(),
      };
      if (formato === 'pdf') await this.exportarS.pdf(datos);
      else await this.exportarS.excel(datos);
    } catch (e) {
      console.log('Error al exportar:', e);
      this.mensajes.error('No se pudo generar el archivo.');
    }
    this.exportando.set(null);
  }
}
