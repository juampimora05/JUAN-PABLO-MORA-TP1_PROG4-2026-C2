import { Service } from '@angular/core';
import QRCode from 'qrcode';

import IFuncion from '../interfaces/Funcion';
import { IResultadoCompra } from './compra.service';
import { IButaca } from '../utilidades/plantilla-sala';

export interface IEntradaParaPdf {
  compra: IResultadoCompra;
  funcion: IFuncion;
  butacas: IButaca[];
  candy: { nombre: string; cantidad: number }[];
}

/*
  ENTRADA EN PDF (mail del 01/01: "les genere el pdf con los datos de la entrada y el QR")
  - El QR lleva el id de la compra: el empleado lo escanea para validar.
  - El mismo QR sirve para retirar el candy (mail del 30/01).
  - El código corto se puede escribir a mano si falla el lector (mail del 06/02).
  Librerías externas: qrcode (genera el QR) y jspdf (arma el PDF).
*/
@Service()
export class EntradaPdfService {
  // Imagen del QR como data URL (para mostrarla en pantalla y en el PDF)
  generarQr(texto: string): Promise<string> {
    return QRCode.toDataURL(texto, { width: 360, margin: 1, color: { dark: '#1d1a16', light: '#ffffff' } });
  }

  async descargar(datos: IEntradaParaPdf) {
    const { compra, funcion, butacas, candy } = datos;
    const qr = await this.generarQr(compra.id);

    // jsPDF pesa bastante: se descarga recién cuando se pide el PDF (import dinámico)
    const { jsPDF } = await import('jspdf');

    // Ticket apaisado de 200 x 90 mm
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [90, 200] });

    // ----- Papel de entrada -----
    pdf.setFillColor(241, 233, 214);
    pdf.rect(0, 0, 200, 90, 'F');

    // Franja superior
    pdf.setFillColor(193, 18, 31);
    pdf.rect(0, 0, 200, 14, 'F');
    pdf.setTextColor(255, 255, 255);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(16);
    pdf.text('GRAN SALA', 8, 9.5);
    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'normal');
    pdf.text('ENTRADA · ADMITE ' + butacas.length, 192, 9.5, { align: 'right' });

    // ----- Datos de la función -----
    const inicio = new Date(funcion.inicio);
    const fecha = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }).format(inicio);
    const hora = new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(inicio);

    pdf.setTextColor(29, 26, 22);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(18);
    pdf.text(this.cortar(funcion.peliculas?.titulo ?? 'Película', 34), 8, 26);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    const fechaLinda = fecha.charAt(0).toUpperCase() + fecha.slice(1);
    pdf.text(`${fechaLinda} · ${hora} h`, 8, 33);
    pdf.text(`${funcion.salas?.nombre ?? ''} · ${funcion.formato} · ${funcion.idioma} · ${funcion.peliculas?.clasificacion ?? ''}`, 8, 39);

    // Butacas
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9);
    pdf.text('BUTACAS', 8, 48);
    pdf.setFont('helvetica', 'normal');
    const listaButacas = butacas
      .map((b) => `${b.fila}${b.numero}${b.tipo === 'vip' ? ' VIP' : b.tipo === 'accesible' ? ' (acc.)' : ''}`)
      .join(', ');
    pdf.text(pdf.splitTextToSize(listaButacas, 120), 8, 53);

    // Candy
    if (candy.length > 0) {
      pdf.setFont('helvetica', 'bold');
      pdf.text('CANDY BAR (retirar con este mismo QR)', 8, 63);
      pdf.setFont('helvetica', 'normal');
      pdf.text(pdf.splitTextToSize(candy.map((c) => `${c.cantidad} x ${c.nombre}`).join(', '), 120), 8, 68);
    }

    // Aviso de película con restricción de edad (mail del 12/02)
    if (compra.requiere_adulto) {
      pdf.setTextColor(179, 19, 26);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(8);
      pdf.text(pdf.splitTextToSize('PELÍCULA CON RESTRICCIÓN DE EDAD: LOS MENORES DEBEN IR ACOMPAÑADOS DE UN ADULTO.', 126), 8, 76);
      pdf.setTextColor(29, 26, 22);
    }

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.text(`Total pagado: $ ${compra.total.toLocaleString('es-AR')} · ${compra.nombre} · ${compra.email}`, 8, 85);

    // ----- Talón con el QR -----
    pdf.setLineDashPattern([2, 2], 0);
    pdf.setDrawColor(150, 140, 120);
    pdf.line(140, 16, 140, 88);
    pdf.setLineDashPattern([], 0);

    pdf.addImage(qr, 'PNG', 147, 18, 46, 46);
    pdf.setFont('courier', 'bold');
    pdf.setFontSize(16);
    pdf.text(compra.codigo, 170, 72, { align: 'center' });
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(7);
    pdf.text('Código para ingresar a mano', 170, 77, { align: 'center' });
    pdf.text('Cada QR se usa una sola vez', 170, 81, { align: 'center' });

    pdf.save(`entrada-gran-sala-${compra.codigo}.pdf`);
  }

  private cortar(texto: string, maximo: number) {
    return texto.length > maximo ? texto.slice(0, maximo - 1) + '…' : texto;
  }
}
