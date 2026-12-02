import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';

import ICompra from '../../../interfaces/Compra';
import { Auth } from '../../../services/auth.service';
import { PerfilService } from '../../../services/perfil.service';
import { EntradaPdfService } from '../../../services/entrada-pdf.service';
import { IResultadoCompra } from '../../../services/compra.service';
import { Icono } from '../../compartidos/icono/icono';
import { Confirmacion } from '../../../services/confirmacion.service';
import { Mensajes } from '../../../services/mensajes.service';
import { ImagenRespaldo } from '../../../directivas/imagen-respaldo';

/*
  MIS ENTRADAS: funciones que todavía no terminaron.
  Desde acá se puede volver a ver el QR o bajar el PDF en cualquier momento.
*/
@Component({
  imports: [DatePipe, CurrencyPipe, RouterLink, Icono, ImagenRespaldo],
  selector: 'app-mis-entradas',
  templateUrl: './mis-entradas.html',
  styleUrl: './mis-entradas.scss',
})
export class MisEntradas implements OnInit {
  private authS = inject(Auth);
  private perfilS = inject(PerfilService);
  private pdfS = inject(EntradaPdfService);
  private confirmacion = inject(Confirmacion);
  private mensajes = inject(Mensajes);

  cargando = signal(true);
  compras = signal<ICompra[]>([]);
  qrAbierto = signal<string | null>(null); // id de la compra con el QR visible
  qrImagen = signal<string | null>(null);
  cancelando = signal<string | null>(null);

  // Próximas: pagadas y cuya función todavía no terminó (ordenadas por fecha)
  proximas = computed(() =>
    this.compras()
      .filter((c) => c.estado === 'pagada' && !this.termino(c))
      .sort((a, b) => a.funciones!.inicio.localeCompare(b.funciones!.inicio)),
  );

  canceladas = computed(() => this.compras().filter((c) => c.estado === 'cancelada'));

  async ngOnInit() {
    await this.cargar();
    this.cargando.set(false);
  }

  private async cargar() {
    const perfil = await this.authS.cargarPerfil();
    if (perfil) this.compras.set(await this.perfilS.obtenerCompras(perfil.id));
  }

  // =====================================================
  // CANCELAR (K1): hasta 2 horas antes y si no se usó
  // =====================================================
  puedeCancelar(c: ICompra) {
    const limite = new Date(c.funciones!.inicio).getTime() - 2 * 60 * 60 * 1000;
    return !c.entrada_validada_en && !c.candy_entregado_en && Date.now() < limite;
  }

  async cancelar(c: ICompra) {
    const pagado = (c.total + c.credito_usado).toLocaleString('es-AR');
    const ok = await this.confirmacion.preguntar(
      'Cancelar compra',
      `Se cancelan tus entradas para "${c.funciones?.peliculas?.titulo}" y te devolvemos $ ${pagado} como crédito ` +
        `para tu próxima compra (no es un reintegro de dinero). Los puntos de esta compra se descuentan.`,
      'Cancelar compra',
    );
    if (!ok) return;

    this.cancelando.set(c.id);
    const respuesta = await this.perfilS.cancelarCompra(c.id);
    this.cancelando.set(null);

    if (respuesta.error) {
      this.mensajes.error(respuesta.error);
      return;
    }

    this.mensajes.exito(`Compra cancelada. Sumaste $ ${respuesta.credito!.toLocaleString('es-AR')} de crédito.`);
    await this.authS.recargarPerfil(); // el carnet muestra el crédito nuevo
    await this.cargar();
  }

  private termino(c: ICompra) {
    const f = c.funciones!;
    return new Date(f.fin ?? f.inicio) < new Date();
  }

  butacasTexto(c: ICompra) {
    return (c.compra_butacas ?? []).map((b) => `${b.fila}${b.numero}`).join(', ');
  }

  candy(c: ICompra) {
    return (c.compra_productos ?? []).map((p) => ({ nombre: p.nombre, cantidad: p.cantidad }));
  }

  // Muestra / oculta el QR de una compra
  async alternarQr(c: ICompra) {
    if (this.qrAbierto() === c.id) {
      this.qrAbierto.set(null);
      return;
    }
    this.qrImagen.set(await this.pdfS.generarQr(c.id));
    this.qrAbierto.set(c.id);
  }

  async descargarPdf(c: ICompra) {
    // El servicio del PDF usa el formato del resultado de compra: lo armamos desde la fila guardada
    const compra = {
      id: c.id,
      codigo: c.codigo,
      total: c.total,
      requiere_adulto: c.requiere_adulto,
      nombre: c.nombre_comprador,
      email: c.email_comprador,
    } as IResultadoCompra;

    await this.pdfS.descargar({
      compra,
      funcion: c.funciones!,
      butacas: (c.compra_butacas ?? []).map((b) => ({ fila: b.fila, numero: b.numero, tipo: b.tipo })),
      candy: this.candy(c),
    });
  }
}
