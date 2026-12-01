import { Component, inject, OnDestroy, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { Auth } from '../../../services/auth.service';
import { ICompraParaValidar, TipoValidacion, ValidacionService } from '../../../services/validacion.service';
import { Icono } from '../../compartidos/icono/icono';

interface IRegistro {
  hora: Date;
  codigo: string;
  titulo: string;
  modo: TipoValidacion;
  ok: boolean;
  detalle: string;
}

// Lo mínimo que usamos del lector de html5-qrcode
interface ILectorQr {
  start(camara: object, config: object, alLeer: (texto: string) => void, alFallar: () => void): Promise<null>;
  stop(): Promise<void>;
  pause(congelar?: boolean): void;
  resume(): void;
}

/*
  VALIDADOR DE ENTRADAS (mail del 06/02)
  - Modo "Sala" o "Candy bar": el mismo QR sirve para los dos, por separado.
  - Lectura con la cámara (librería html5-qrcode) o código a mano.
  - Primero se CONSULTA (se ven los datos) y después se VALIDA con un toque.
  - La base garantiza que cada QR se use una sola vez por modo.
*/
@Component({
  imports: [ReactiveFormsModule, RouterLink, DatePipe, Icono],
  selector: 'app-validador',
  styleUrl: './validador.scss',
  templateUrl: './validador.html',
})
export class Validador implements OnDestroy {
  authS = inject(Auth);
  private validacionS = inject(ValidacionService);

  modo = signal<TipoValidacion>('sala');
  camaraActiva = signal(false);
  errorCamara = signal<string | null>(null);
  procesando = signal(false);

  // Lo que se muestra en la tarjeta de resultado
  compra = signal<ICompraParaValidar | null>(null);
  codigoLeido = signal<string | null>(null);
  estado = signal<'pendiente' | 'validada' | 'rechazada' | null>(null);
  mensaje = signal<string | null>(null);

  historial = signal<IRegistro[]>([]);

  private lector?: ILectorQr;

  // Código a mano: los 8 caracteres del ticket (o el id completo del QR).
  // Va dentro de un FormGroup: así Angular maneja el submit y la página no se recarga.
  formManual = new FormGroup({
    codigo: new FormControl('', [Validators.required, Validators.minLength(8)]),
  });

  ngOnInit() {
    this.authS.cargarPerfil();
  }

  async ngOnDestroy() {
    await this.apagarCamara();
  }

  cambiarModo(modo: TipoValidacion) {
    this.modo.set(modo);
    this.limpiar();
  }

  // =====================================
  // CÁMARA
  // =====================================
  async encenderCamara() {
    this.errorCamara.set(null);

    try {
      // La librería se descarga recién al encender la cámara
      const { Html5Qrcode } = await import('html5-qrcode');
      this.lector = new Html5Qrcode('lector-qr') as unknown as ILectorQr;
      this.camaraActiva.set(true);

      await this.lector.start(
        { facingMode: 'environment' }, // cámara trasera del celular
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (texto) => this.alLeerQr(texto),
        () => {}, // cuadros sin QR: no hacemos nada
      );
    } catch {
      this.camaraActiva.set(false);
      this.errorCamara.set('No se pudo usar la cámara. Revisá el permiso del navegador o ingresá el código a mano.');
    }
  }

  async apagarCamara() {
    if (this.lector && this.camaraActiva()) {
      try {
        await this.lector.stop();
      } catch {
        // ya estaba apagada
      }
    }
    this.camaraActiva.set(false);
  }

  private alLeerQr(texto: string) {
    if (this.procesando() || this.compra()) return;
    this.lector?.pause(true); // congelamos la imagen mientras se consulta
    this.consultar(texto);
  }

  // =====================================
  // CÓDIGO A MANO
  // =====================================
  buscarManual() {
    const control = this.formManual.controls.codigo;
    if (control.invalid) {
      control.markAsTouched();
      return;
    }
    this.consultar(control.value!.trim());
  }

  // =====================================
  // CONSULTAR Y VALIDAR
  // =====================================
  private async consultar(codigo: string) {
    this.procesando.set(true);
    this.codigoLeido.set(codigo);

    const respuesta = await this.validacionS.consultar(codigo);
    this.procesando.set(false);

    if (respuesta.error) {
      this.mostrarRechazo(respuesta.error, codigo, '—');
      return;
    }

    const compra = respuesta.compra!;
    this.compra.set(compra);

    // Avisamos enseguida si ya no sirve, antes de que toquen "Validar"
    const motivo = this.motivoInvalida(compra);
    if (motivo) {
      this.estado.set('rechazada');
      this.mensaje.set(motivo);
      this.registrar(compra.codigo, compra.titulo, false, motivo);
    } else {
      this.estado.set('pendiente');
      this.mensaje.set(null);
    }
  }

  private motivoInvalida(c: ICompraParaValidar): string | null {
    if (c.estado === 'cancelada') return 'Compra cancelada: la entrada no es válida.';
    if (c.funcion_cancelada) return 'La función fue cancelada.';

    if (this.modo() === 'sala') {
      if (c.entrada_validada_en) return 'Esta entrada ya se usó.';
      if (new Date(c.fin) < new Date()) return 'La función ya terminó.';
    } else {
      if (!c.tiene_candy) return 'Esta compra no incluye candy.';
      if (c.candy_entregado_en) return 'El candy ya se entregó.';
    }
    return null;
  }

  async validar() {
    const codigo = this.codigoLeido();
    if (!codigo) return;

    this.procesando.set(true);
    const respuesta = await this.validacionS.validar(codigo, this.modo());
    this.procesando.set(false);

    if (respuesta.error) {
      this.mostrarRechazo(respuesta.error, codigo, this.compra()?.titulo ?? '—');
      return;
    }

    this.compra.set(respuesta.compra!);
    this.estado.set('validada');
    this.mensaje.set(this.modo() === 'sala' ? 'Entrada validada. ¡Buena función!' : 'Candy entregado.');
    this.registrar(respuesta.compra!.codigo, respuesta.compra!.titulo, true, this.mensaje()!);
  }

  private mostrarRechazo(mensaje: string, codigo: string, titulo: string) {
    this.estado.set('rechazada');
    this.mensaje.set(mensaje);
    this.registrar(codigo.slice(0, 8).toUpperCase(), titulo, false, mensaje);
  }

  private registrar(codigo: string, titulo: string, ok: boolean, detalle: string) {
    this.historial.update((lista) =>
      [{ hora: new Date(), codigo, titulo, modo: this.modo(), ok, detalle }, ...lista].slice(0, 15),
    );
  }

  // Deja todo listo para el próximo QR
  limpiar() {
    this.compra.set(null);
    this.codigoLeido.set(null);
    this.estado.set(null);
    this.mensaje.set(null);
    this.formManual.reset({ codigo: '' });
    if (this.camaraActiva()) this.lector?.resume();
  }

  cerrarSesion() {
    this.apagarCamara();
    this.authS.cerrarSesion();
  }
}
