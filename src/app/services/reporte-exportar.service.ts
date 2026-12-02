import { Service } from '@angular/core';
import { IDiaFacturacion, IPeliculaVista, IProductoVendido } from './reporte.service';

export interface IDatosReporte {
  desde: string; // 'YYYY-MM-DD'
  hasta: string;
  dias: IDiaFacturacion[];
  peliculas: IPeliculaVista[];
  productos: IProductoVendido[];
}

/*
  EXPORTAR EL REPORTE (A4)
  - PDF con jsPDF (la misma librería de las entradas).
  - Excel (.xlsx real) con write-excel-file: chica y sin vulnerabilidades conocidas.
  Las dos se cargan con import() dinámico: solo se descargan cuando se aprieta el botón.
*/
@Service()
export class ReporteExportarService {
  // 'YYYY-MM-DD' -> 'DD/MM/YYYY'
  private fecha(texto: string) {
    const [a, m, d] = texto.split('-');
    return `${d}/${m}/${a}`;
  }

  private pesos(valor: number) {
    return '$ ' + Math.round(valor).toLocaleString('es-AR');
  }

  private nombreArchivo(datos: IDatosReporte, extension: string) {
    return `gran-sala-reporte-${datos.desde}-al-${datos.hasta}.${extension}`;
  }

  private totales(dias: IDiaFacturacion[]) {
    return dias.reduce(
      (t, d) => ({
        compras: t.compras + d.compras,
        entradas: t.entradas + d.entradas,
        productos: t.productos + d.productos,
        facturado: t.facturado + d.facturado,
      }),
      { compras: 0, entradas: 0, productos: 0, facturado: 0 },
    );
  }

  // =====================================================
  // PDF
  // =====================================================
  async pdf(datos: IDatosReporte) {
    const { jsPDF } = await import('jspdf');
    const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
    const ancho = pdf.internal.pageSize.getWidth();
    const alto = pdf.internal.pageSize.getHeight();
    const margen = 16;
    let y = 0;

    // Encabezado
    pdf.setFillColor(10, 10, 12);
    pdf.rect(0, 0, ancho, 30, 'F');
    pdf.setTextColor(241, 233, 214);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(18);
    pdf.text('GRAN SALA', margen, 15);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    pdf.text(`Reporte de ventas del ${this.fecha(datos.desde)} al ${this.fecha(datos.hasta)}`, margen, 22);
    pdf.text(`Generado el ${new Date().toLocaleString('es-AR', { hourCycle: 'h23' })}`, ancho - margen, 22, { align: 'right' });

    pdf.setTextColor(20, 20, 20);
    y = 42;

    // Una tabla simple: encabezado gris y filas con línea fina
    const tabla = (titulo: string, columnas: { texto: string; x: number; derecha?: boolean }[], filas: string[][], negritaUltima = false) => {
      if (y > alto - 40) {
        pdf.addPage();
        y = 20;
      }
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(12);
      pdf.text(titulo, margen, y);
      y += 6;

      pdf.setFillColor(236, 232, 222);
      pdf.rect(margen, y - 4.5, ancho - margen * 2, 7, 'F');
      pdf.setFontSize(9);
      for (const c of columnas) pdf.text(c.texto, c.x, y, { align: c.derecha ? 'right' : 'left' });
      y += 7;

      pdf.setFont('helvetica', 'normal');
      filas.forEach((fila, i) => {
        if (y > alto - 16) {
          pdf.addPage();
          y = 20;
        }
        const ultima = negritaUltima && i === filas.length - 1;
        pdf.setFont('helvetica', ultima ? 'bold' : 'normal');
        fila.forEach((valor, j) => pdf.text(valor, columnas[j].x, y, { align: columnas[j].derecha ? 'right' : 'left' }));
        pdf.setDrawColor(225, 222, 214);
        pdf.line(margen, y + 2, ancho - margen, y + 2);
        y += 6.5;
      });
      y += 8;
    };

    // 1. Facturación por día
    const total = this.totales(datos.dias);
    const derecha = ancho - margen;
    tabla(
      'Facturación y entradas por día',
      [
        { texto: 'Día', x: margen + 2 },
        { texto: 'Compras', x: 95, derecha: true },
        { texto: 'Entradas', x: 125, derecha: true },
        { texto: 'Candy (u.)', x: 155, derecha: true },
        { texto: 'Facturado', x: derecha - 2, derecha: true },
      ],
      [
        ...datos.dias.map((d) => [this.fecha(d.dia), `${d.compras}`, `${d.entradas}`, `${d.productos}`, this.pesos(d.facturado)]),
        ['Total', `${total.compras}`, `${total.entradas}`, `${total.productos}`, this.pesos(total.facturado)],
      ],
      true,
    );

    // 2. Películas más vistas
    tabla(
      'Películas más vistas',
      [
        { texto: '#', x: margen + 2 },
        { texto: 'Película', x: margen + 12 },
        { texto: 'Entradas', x: derecha - 2, derecha: true },
      ],
      datos.peliculas.length
        ? datos.peliculas.map((p, i) => [`${i + 1}`, p.titulo, `${p.entradas}`])
        : [['', 'Sin funciones en este período', '']],
    );

    // 3. Candy
    tabla(
      'Productos del candy más vendidos',
      [
        { texto: '#', x: margen + 2 },
        { texto: 'Producto', x: margen + 12 },
        { texto: 'Sueltos', x: 125, derecha: true },
        { texto: 'En combos', x: 155, derecha: true },
        { texto: 'Total', x: derecha - 2, derecha: true },
      ],
      datos.productos.length
        ? datos.productos.map((p, i) => [`${i + 1}`, p.producto, `${p.sueltos}`, `${p.en_combos}`, `${p.unidades}`])
        : [['', 'Sin ventas de candy en este período', '', '', '']],
    );

    pdf.save(this.nombreArchivo(datos, 'pdf'));
  }

  // =====================================================
  // EXCEL: una hoja por tabla
  // =====================================================
  async excel(datos: IDatosReporte) {
    const { default: writeXlsxFile } = await import('write-excel-file/browser');

    const encabezado = (textos: string[]) => textos.map((t) => ({ value: t, fontWeight: 'bold' as const, backgroundColor: '#ECE8DE' }));
    const total = this.totales(datos.dias);

    const facturacion = [
      encabezado(['Día', 'Compras', 'Entradas', 'Productos de candy', 'Facturado ($)']),
      ...datos.dias.map((d) => [
        { value: this.fecha(d.dia), type: String },
        { value: d.compras, type: Number },
        { value: d.entradas, type: Number },
        { value: d.productos, type: Number },
        { value: d.facturado, type: Number, format: '#,##0' },
      ]),
      [
        { value: 'Total', fontWeight: 'bold' as const },
        { value: total.compras, type: Number, fontWeight: 'bold' as const },
        { value: total.entradas, type: Number, fontWeight: 'bold' as const },
        { value: total.productos, type: Number, fontWeight: 'bold' as const },
        { value: total.facturado, type: Number, format: '#,##0', fontWeight: 'bold' as const },
      ],
    ];

    const peliculas = [
      encabezado(['Puesto', 'Película', 'Entradas']),
      ...datos.peliculas.map((p, i) => [
        { value: i + 1, type: Number },
        { value: p.titulo, type: String },
        { value: p.entradas, type: Number },
      ]),
    ];

    const productos = [
      encabezado(['Puesto', 'Producto', 'Sueltos', 'En combos', 'Total']),
      ...datos.productos.map((p, i) => [
        { value: i + 1, type: Number },
        { value: p.producto, type: String },
        { value: p.sueltos, type: Number },
        { value: p.en_combos, type: Number },
        { value: p.unidades, type: Number },
      ]),
    ];

    await writeXlsxFile([
      { data: facturacion, sheet: 'Facturación', columns: [{ width: 14 }, { width: 10 }, { width: 10 }, { width: 18 }, { width: 16 }] },
      { data: peliculas, sheet: 'Más vistas', columns: [{ width: 8 }, { width: 36 }, { width: 10 }] },
      { data: productos, sheet: 'Candy', columns: [{ width: 8 }, { width: 30 }, { width: 10 }, { width: 12 }, { width: 10 }] },
    ] as any).toFile(this.nombreArchivo(datos, 'xlsx'));
  }
}
