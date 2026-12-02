import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import { ICupon, IRecompensa } from '../../../interfaces/Promociones';
import { IProducto } from '../../../interfaces/CandyBar';
import { PromocionService } from '../../../services/promocion.service';
import { CandyService } from '../../../services/candy.service';
import { Mensajes } from '../../../services/mensajes.service';
import { Confirmacion } from '../../../services/confirmacion.service';
import { Icono } from '../../compartidos/icono/icono';
import { ErrorCampo } from '../../compartidos/error-campo/error-campo';

/*
  PROMOCIONES
  - Cupón de primera compra (A1): uno solo, se cambia el porcentaje.
  - Cupones para mayores de 50 (A2): la edad la controla la base al comprar.
  - Recompensas del programa de puntos (L2).
*/
@Component({
  imports: [ReactiveFormsModule, Icono, ErrorCampo],
  selector: 'app-promociones',
  styleUrls: ['../candybar/candy-comun.scss', './promociones.scss'],
  templateUrl: './promociones.html',
})
export class Promociones implements OnInit {
  private promoS = inject(PromocionService);
  private candyS = inject(CandyService);
  private mensajes = inject(Mensajes);
  private confirmacion = inject(Confirmacion);

  cupones = signal<ICupon[]>([]);
  recompensas = signal<IRecompensa[]>([]);
  productos = signal<IProducto[]>([]);

  primeraCompra = computed(() => this.cupones().find((c) => c.tipo === 'primera_compra') ?? null);
  cuponesMayores = computed(() => this.cupones().filter((c) => c.tipo === 'mayores_50'));

  // ---------- Formularios ----------
  formPrimera = new FormGroup({
    porcentaje: new FormControl<number | null>(null, [Validators.required, Validators.min(1), Validators.max(100)]),
    activo: new FormControl(true),
  });

  cuponEditando = signal<number | null>(null);
  formCupon = new FormGroup({
    nombre: new FormControl('', [Validators.required, Validators.minLength(3)]),
    porcentaje: new FormControl<number | null>(null, [Validators.required, Validators.min(1), Validators.max(100)]),
    activo: new FormControl(true),
  });

  recompensaEditando = signal<number | null>(null);
  formRecompensa = new FormGroup({
    nombre: new FormControl('', [Validators.required, Validators.minLength(3)]),
    tipo: new FormControl<'entrada' | 'producto'>('entrada', { nonNullable: true }),
    producto_id: new FormControl<number | null>(null),
    costo_puntos: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
    activa: new FormControl(true),
  });

  constructor() {
    // Si la recompensa es un producto, hay que elegir cuál (validador dinámico)
    this.formRecompensa.controls.tipo.valueChanges.subscribe((tipo) => {
      const producto = this.formRecompensa.controls.producto_id;
      if (tipo === 'producto') {
        producto.setValidators(Validators.required);
      } else {
        producto.clearValidators();
        producto.setValue(null);
      }
      producto.updateValueAndValidity();
    });
  }

  async ngOnInit() {
    await this.cargar();
  }

  private async cargar() {
    const [cupones, recompensas, productos] = await Promise.all([
      this.promoS.obtenerCupones(),
      this.promoS.obtenerRecompensas(),
      this.candyS.obtenerProductos(),
    ]);
    this.cupones.set(cupones);
    this.recompensas.set(recompensas);
    this.productos.set(productos);

    const primera = this.primeraCompra();
    if (primera) this.formPrimera.setValue({ porcentaje: Number(primera.porcentaje), activo: primera.activo });
  }

  // =====================================================
  // CUPÓN DE PRIMERA COMPRA
  // =====================================================
  async guardarPrimera() {
    const primera = this.primeraCompra();
    if (this.formPrimera.invalid || !primera) {
      this.formPrimera.markAllAsTouched();
      return;
    }
    const v = this.formPrimera.getRawValue();
    const ok = await this.promoS.guardarCupon({ id: primera.id, porcentaje: v.porcentaje!, activo: !!v.activo });
    if (ok) {
      this.mensajes.exito(`Cupón de primera compra: ${v.porcentaje}% ${v.activo ? '' : '(desactivado)'}`);
      await this.cargar();
    } else {
      this.mensajes.error('No se pudo guardar el cupón.');
    }
  }

  // =====================================================
  // CUPONES PARA MAYORES DE 50
  // =====================================================
  editarCupon(c: ICupon) {
    this.cuponEditando.set(c.id!);
    this.formCupon.setValue({ nombre: c.nombre, porcentaje: Number(c.porcentaje), activo: c.activo });
  }

  cancelarCupon() {
    this.cuponEditando.set(null);
    this.formCupon.reset({ nombre: '', porcentaje: null, activo: true });
  }

  async guardarCupon() {
    if (this.formCupon.invalid) {
      this.formCupon.markAllAsTouched();
      return;
    }
    const v = this.formCupon.getRawValue();
    const ok = await this.promoS.guardarCupon({
      id: this.cuponEditando() ?? undefined,
      nombre: v.nombre!.trim(),
      tipo: 'mayores_50',
      porcentaje: v.porcentaje!,
      activo: !!v.activo,
    });
    if (ok) {
      this.mensajes.exito(this.cuponEditando() ? 'Cupón actualizado.' : 'Cupón creado.');
      this.cancelarCupon();
      await this.cargar();
    } else {
      this.mensajes.error('No se pudo guardar el cupón.');
    }
  }

  async alternarCupon(c: ICupon) {
    await this.promoS.guardarCupon({ id: c.id, activo: !c.activo });
    await this.cargar();
  }

  async eliminarCupon(c: ICupon) {
    const ok = await this.confirmacion.preguntar('Eliminar cupón', `¿Eliminar el cupón "${c.nombre}"?`, 'Eliminar');
    if (!ok) return;
    if (await this.promoS.eliminarCupon(c.id!)) {
      this.mensajes.exito('Cupón eliminado.');
      await this.cargar();
    } else {
      this.mensajes.error('No se pudo eliminar: ya se usó en compras. Desactivalo en su lugar.');
    }
  }

  // =====================================================
  // RECOMPENSAS
  // =====================================================
  editarRecompensa(r: IRecompensa) {
    this.recompensaEditando.set(r.id!);
    this.formRecompensa.setValue({
      nombre: r.nombre,
      tipo: r.tipo,
      producto_id: r.producto_id,
      costo_puntos: r.costo_puntos,
      activa: r.activa,
    });
  }

  cancelarRecompensa() {
    this.recompensaEditando.set(null);
    this.formRecompensa.reset({ nombre: '', tipo: 'entrada', producto_id: null, costo_puntos: null, activa: true });
  }

  async guardarRecompensa() {
    if (this.formRecompensa.invalid) {
      this.formRecompensa.markAllAsTouched();
      return;
    }
    const v = this.formRecompensa.getRawValue();
    const ok = await this.promoS.guardarRecompensa({
      id: this.recompensaEditando() ?? undefined,
      nombre: v.nombre!.trim(),
      tipo: v.tipo,
      producto_id: v.tipo === 'producto' ? Number(v.producto_id) : null,
      costo_puntos: v.costo_puntos!,
      activa: !!v.activa,
    });
    if (ok) {
      this.mensajes.exito(this.recompensaEditando() ? 'Recompensa actualizada.' : 'Recompensa creada.');
      this.cancelarRecompensa();
      await this.cargar();
    } else {
      this.mensajes.error('No se pudo guardar la recompensa.');
    }
  }

  async alternarRecompensa(r: IRecompensa) {
    await this.promoS.guardarRecompensa({ id: r.id, activa: !r.activa });
    await this.cargar();
  }

  async eliminarRecompensa(r: IRecompensa) {
    const ok = await this.confirmacion.preguntar('Eliminar recompensa', `¿Eliminar "${r.nombre}"?`, 'Eliminar');
    if (!ok) return;
    const error = await this.promoS.eliminarRecompensa(r.id!);
    if (error) {
      this.mensajes.error(error);
    } else {
      this.mensajes.exito('Recompensa eliminada.');
      await this.cargar();
    }
  }
}
