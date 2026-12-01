import { Component, inject, input, OnDestroy, OnInit, output, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { AbstractControl, FormArray, FormControl, FormGroup, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';

import { ICombo, IProducto } from '../../../../interfaces/CandyBar';
import { CandyService } from '../../../../services/candy.service';
import { Mensajes } from '../../../../services/mensajes.service';
import { Confirmacion } from '../../../../services/confirmacion.service';
import { Icono } from '../../../compartidos/icono/icono';
import { ErrorCampo } from '../../../compartidos/error-campo/error-campo';

// Una fila del combo: qué producto y cuántos
type FilaCombo = FormGroup<{
  producto_id: FormControl<number | null>;
  cantidad: FormControl<number>;
}>;

// Validador del FormArray: al menos un producto y sin repetir
function productosValidos(): ValidatorFn {
  return (control: AbstractControl) => {
    const filas = (control as FormArray<FilaCombo>).value;
    if (filas.length === 0) return { sinProductos: true };

    const ids = filas.map((f) => f.producto_id).filter((id) => id !== null);
    return new Set(ids).size !== ids.length ? { productoRepetido: true } : null;
  };
}

/*
  COMBOS: "entrada + pochoclos + bebida a un precio fijo" (mail del 03/03)
  La lista de productos del combo es un FormArray (clase 04): se agregan y
  quitan filas, cada una un FormGroup con producto y cantidad.
*/
@Component({
  imports: [ReactiveFormsModule, CurrencyPipe, Icono, ErrorCampo],
  selector: 'app-combos-candy',
  styleUrls: ['../candy-comun.scss', './combos-candy.scss'],
  templateUrl: './combos-candy.html',
})
export class CombosCandy implements OnInit, OnDestroy {
  private candyS = inject(CandyService);
  private mensajes = inject(Mensajes);
  private confirmacion = inject(Confirmacion);

  combos = input.required<ICombo[]>();
  productos = input.required<IProducto[]>();
  cambio = output<void>();

  vista = signal<'lista' | 'formulario'>('lista');
  editandoId = signal<number | null>(null);
  guardando = signal(false);
  valorSuelto = signal(0); // lo que costarían los productos por separado

  private suscripcion?: Subscription;

  formulario = new FormGroup({
    nombre: new FormControl('', [Validators.required, Validators.minLength(3)]),
    descripcion: new FormControl(''),
    precio: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
    incluye_entrada: new FormControl(true, { nonNullable: true }),
    destacado: new FormControl(true, { nonNullable: true }),
    activo: new FormControl(true, { nonNullable: true }),
    items: new FormArray<FilaCombo>([], productosValidos()),
  });

  get items() {
    return this.formulario.controls.items;
  }

  ngOnInit() {
    // Cada cambio de productos recalcula cuánto saldrían por separado
    this.suscripcion = this.items.valueChanges.subscribe(() => this.calcularValorSuelto());
  }

  ngOnDestroy() {
    this.suscripcion?.unsubscribe();
  }

  // ---------- FormArray ----------
  private nuevaFila(productoId: number | null = null, cantidad = 1): FilaCombo {
    return new FormGroup({
      producto_id: new FormControl<number | null>(productoId, Validators.required),
      cantidad: new FormControl(cantidad, { nonNullable: true, validators: [Validators.required, Validators.min(1), Validators.max(10)] }),
    });
  }

  agregarFila() {
    this.items.push(this.nuevaFila());
  }

  quitarFila(indice: number) {
    this.items.removeAt(indice);
  }

  private calcularValorSuelto() {
    const total = this.items.value.reduce((suma, fila) => {
      const producto = this.productos().find((p) => p.id === Number(fila.producto_id));
      return suma + (producto?.precio ?? 0) * (fila.cantidad ?? 0);
    }, 0);
    this.valorSuelto.set(total);
  }

  // ---------- Abrir / guardar ----------
  abrirNuevo() {
    this.editandoId.set(null);
    this.items.clear();
    this.formulario.reset({ nombre: '', descripcion: '', precio: null, incluye_entrada: true, destacado: true, activo: true });
    this.agregarFila();
    this.vista.set('formulario');
  }

  abrirEditar(c: ICombo) {
    this.editandoId.set(c.id!);
    this.items.clear();
    (c.combo_productos ?? []).forEach((cp) => this.items.push(this.nuevaFila(cp.producto_id, cp.cantidad)));
    this.formulario.patchValue({
      nombre: c.nombre,
      descripcion: c.descripcion ?? '',
      precio: c.precio,
      incluye_entrada: c.incluye_entrada,
      destacado: c.destacado,
      activo: c.activo,
    });
    this.calcularValorSuelto();
    this.vista.set('formulario');
  }

  async guardar() {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.mensajes.error('Revisá los campos del combo.');
      return;
    }

    this.guardando.set(true);
    const v = this.formulario.getRawValue();
    const ok = await this.candyS.guardarCombo(
      {
        id: this.editandoId() ?? undefined,
        nombre: v.nombre!.trim(),
        descripcion: v.descripcion?.trim() || null,
        precio: v.precio!,
        incluye_entrada: v.incluye_entrada,
        destacado: v.destacado,
        activo: v.activo,
      },
      v.items.map((fila) => ({ producto_id: Number(fila.producto_id), cantidad: fila.cantidad })),
    );
    this.guardando.set(false);

    if (ok) {
      this.mensajes.exito(this.editandoId() ? 'Combo actualizado.' : 'Combo creado.');
      this.vista.set('lista');
      this.cambio.emit();
    } else {
      this.mensajes.error('No se pudo guardar el combo.');
    }
  }

  // ---------- Lista ----------
  detalle(c: ICombo) {
    const items = (c.combo_productos ?? []).map((cp) => `${cp.cantidad} ${cp.productos?.nombre}`);
    return [c.incluye_entrada ? '1 entrada' : null, ...items].filter(Boolean).join(' + ');
  }

  async alternarEstado(c: ICombo) {
    if (await this.candyS.cambiarEstadoCombo(c)) {
      this.mensajes.info(c.activo ? 'Combo oculto en la compra.' : 'Combo visible en la compra.');
      this.cambio.emit();
    }
  }

  async eliminar(c: ICombo) {
    if (!(await this.confirmacion.preguntar('Eliminar combo', `¿Eliminar "${c.nombre}"?`, 'Eliminar'))) return;

    if (await this.candyS.eliminarCombo(c.id!)) {
      this.mensajes.exito('Combo eliminado.');
      this.cambio.emit();
    } else {
      this.mensajes.error('No se pudo eliminar el combo.');
    }
  }
}
