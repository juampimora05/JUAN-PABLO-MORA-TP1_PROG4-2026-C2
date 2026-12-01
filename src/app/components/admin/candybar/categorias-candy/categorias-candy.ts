import { Component, inject, input, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import { ICategoria, IProducto } from '../../../../interfaces/CandyBar';
import { CandyService } from '../../../../services/candy.service';
import { Mensajes } from '../../../../services/mensajes.service';
import { Confirmacion } from '../../../../services/confirmacion.service';
import { Icono } from '../../../compartidos/icono/icono';
import { ErrorCampo } from '../../../compartidos/error-campo/error-campo';

@Component({
  imports: [ReactiveFormsModule, Icono, ErrorCampo],
  selector: 'app-categorias-candy',
  styleUrl: '../candy-comun.scss',
  templateUrl: './categorias-candy.html',
})
export class CategoriasCandy {
  private candyS = inject(CandyService);
  private mensajes = inject(Mensajes);
  private confirmacion = inject(Confirmacion);

  categorias = input.required<ICategoria[]>();
  productos = input.required<IProducto[]>();
  cambio = output<void>();

  // null = creando una nueva; número = editando esa categoría
  editandoId = signal<number | null>(null);

  formulario = new FormGroup({
    nombre: new FormControl('', [Validators.required, Validators.minLength(2)]),
    orden: new FormControl(0, [Validators.required, Validators.min(0)]),
  });

  cantidadProductos(c: ICategoria) {
    return this.productos().filter((p) => p.categoria_id === c.id).length;
  }

  editar(c: ICategoria) {
    this.editandoId.set(c.id!);
    this.formulario.setValue({ nombre: c.nombre, orden: c.orden });
  }

  cancelar() {
    this.editandoId.set(null);
    this.formulario.reset({ nombre: '', orden: 0 });
  }

  async guardar() {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const ok = await this.candyS.guardarCategoria({
      id: this.editandoId() ?? undefined,
      nombre: this.formulario.value.nombre!.trim(),
      orden: this.formulario.value.orden ?? 0,
    });

    if (ok) {
      this.mensajes.exito(this.editandoId() ? 'Categoría actualizada.' : 'Categoría creada.');
      this.cancelar();
      this.cambio.emit();
    } else {
      this.mensajes.error('No se pudo guardar. ¿Ya existe una categoría con ese nombre?');
    }
  }

  async eliminar(c: ICategoria) {
    if (this.cantidadProductos(c) > 0) {
      this.mensajes.error('No se puede borrar una categoría que tiene productos. Movelos a otra primero.');
      return;
    }

    if (!(await this.confirmacion.preguntar('Eliminar categoría', `¿Eliminar "${c.nombre}"?`, 'Eliminar'))) return;

    if (await this.candyS.eliminarCategoria(c.id!)) {
      this.mensajes.exito('Categoría eliminada.');
      this.cambio.emit();
    } else {
      this.mensajes.error('No se pudo eliminar la categoría.');
    }
  }
}
