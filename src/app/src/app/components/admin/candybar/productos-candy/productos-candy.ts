import { Component, inject, input, output, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import { ICategoria, IProducto } from '../../../../interfaces/CandyBar';
import { CandyService } from '../../../../services/candy.service';
import { Mensajes } from '../../../../services/mensajes.service';
import { Confirmacion } from '../../../../services/confirmacion.service';
import { Icono } from '../../../compartidos/icono/icono';
import { ErrorCampo } from '../../../compartidos/error-campo/error-campo';

@Component({
  imports: [ReactiveFormsModule, CurrencyPipe, Icono, ErrorCampo],
  selector: 'app-productos-candy',
  styleUrl: '../candy-comun.scss',
  templateUrl: './productos-candy.html',
})
export class ProductosCandy {
  private candyS = inject(CandyService);
  private mensajes = inject(Mensajes);
  private confirmacion = inject(Confirmacion);

  productos = input.required<IProducto[]>();
  categorias = input.required<ICategoria[]>();
  cambio = output<void>();

  editandoId = signal<number | null>(null);
  guardando = signal(false);

  formulario = new FormGroup({
    nombre: new FormControl('', [Validators.required, Validators.minLength(2)]),
    descripcion: new FormControl(''),
    precio: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
    categoria_id: new FormControl<number | null>(null, Validators.required),
    activo: new FormControl(true),
  });

  nombreCategoria(id: number) {
    return this.categorias().find((c) => c.id === id)?.nombre ?? '—';
  }

  editar(p: IProducto) {
    this.editandoId.set(p.id!);
    this.formulario.setValue({
      nombre: p.nombre,
      descripcion: p.descripcion ?? '',
      precio: p.precio,
      categoria_id: p.categoria_id,
      activo: p.activo,
    });
  }

  cancelar() {
    this.editandoId.set(null);
    this.formulario.reset({ nombre: '', descripcion: '', precio: null, categoria_id: null, activo: true });
  }

  async guardar() {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    this.guardando.set(true);
    const v = this.formulario.getRawValue();
    const ok = await this.candyS.guardarProducto({
      id: this.editandoId() ?? undefined,
      nombre: v.nombre!.trim(),
      descripcion: v.descripcion?.trim() || null,
      precio: v.precio!,
      categoria_id: Number(v.categoria_id),
      activo: !!v.activo,
      imagen: null,
    });
    this.guardando.set(false);

    if (ok) {
      // Un cambio de precio queda registrado solo en el log de actividad (trigger)
      this.mensajes.exito(this.editandoId() ? 'Producto actualizado.' : 'Producto creado.');
      this.cancelar();
      this.cambio.emit();
    } else {
      this.mensajes.error('No se pudo guardar el producto.');
    }
  }

  async alternarEstado(p: IProducto) {
    if (await this.candyS.cambiarEstadoProducto(p)) {
      this.mensajes.info(p.activo ? 'Producto oculto en la compra.' : 'Producto visible en la compra.');
      this.cambio.emit();
    }
  }

  async eliminar(p: IProducto) {
    if (!(await this.confirmacion.preguntar('Eliminar producto', `¿Eliminar "${p.nombre}"?`, 'Eliminar'))) return;

    if (await this.candyS.eliminarProducto(p.id!)) {
      this.mensajes.exito('Producto eliminado.');
      this.cambio.emit();
    } else {
      this.mensajes.error('No se puede eliminar: está en un combo. Ocultalo o sacalo del combo primero.');
    }
  }
}
