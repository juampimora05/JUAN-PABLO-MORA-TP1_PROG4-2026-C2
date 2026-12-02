import { inject, Service } from '@angular/core';
import { Supabase } from './supabase.service';
import { ICategoria, ICombo, IProducto } from '../interfaces/CandyBar';

export interface IItemCombo {
  producto_id: number;
  cantidad: number;
}

// ABM del candy bar para el panel de administración (mails del 30/01 y 03/03)
@Service()
export class CandyService {
  private supabaseS = inject(Supabase);

  private get sup() {
    return this.supabaseS.Supabase;
  }

  // =====================================
  // CATEGORÍAS
  // =====================================
  async obtenerCategorias(): Promise<ICategoria[]> {
    const { data, error } = await this.sup.from('categorias').select('*').order('orden').order('nombre');
    if (error) console.log('Error al obtener categorías:', error.message);
    return (data ?? []) as ICategoria[];
  }

  async guardarCategoria(categoria: ICategoria) {
    const datos = { nombre: categoria.nombre, orden: categoria.orden };
    const { error } = categoria.id
      ? await this.sup.from('categorias').update(datos).eq('id', categoria.id)
      : await this.sup.from('categorias').insert(datos);

    if (error) console.log('Error al guardar categoría:', error.message);
    return !error;
  }

  // La base no deja borrar una categoría con productos (on delete restrict)
  async eliminarCategoria(id: number) {
    const { error } = await this.sup.from('categorias').delete().eq('id', id);
    if (error) console.log('Error al eliminar categoría:', error.message);
    return !error;
  }

  // =====================================
  // PRODUCTOS
  // =====================================
  async obtenerProductos(): Promise<IProducto[]> {
    const { data, error } = await this.sup.from('productos').select('*').order('nombre');
    if (error) console.log('Error al obtener productos:', error.message);
    return (data ?? []) as IProducto[];
  }

  async guardarProducto(producto: IProducto) {
    const datos = {
      nombre: producto.nombre,
      descripcion: producto.descripcion,
      precio: producto.precio,
      categoria_id: producto.categoria_id,
      activo: producto.activo,
    };

    const { error } = producto.id
      ? await this.sup.from('productos').update(datos).eq('id', producto.id)
      : await this.sup.from('productos').insert(datos);

    if (error) console.log('Error al guardar producto:', error.message);
    return !error;
  }

  async cambiarEstadoProducto(producto: IProducto) {
    const { error } = await this.sup.from('productos').update({ activo: !producto.activo }).eq('id', producto.id);
    return !error;
  }

  // La base no deja borrar un producto que está en un combo
  async eliminarProducto(id: number) {
    const { error } = await this.sup.from('productos').delete().eq('id', id);
    if (error) console.log('Error al eliminar producto:', error.message);
    return !error;
  }

  // =====================================
  // COMBOS (con sus productos)
  // =====================================
  async obtenerCombos(): Promise<ICombo[]> {
    const { data, error } = await this.sup
      .from('combos')
      .select('*, combo_productos(producto_id, cantidad, productos(nombre, precio))')
      .order('precio');

    if (error) console.log('Error al obtener combos:', error.message);
    return (data ?? []) as ICombo[];
  }

  async guardarCombo(combo: ICombo, items: IItemCombo[]) {
    const datos = {
      nombre: combo.nombre,
      descripcion: combo.descripcion,
      precio: combo.precio,
      incluye_entrada: combo.incluye_entrada,
      destacado: combo.destacado,
      activo: combo.activo,
    };

    // 1. Guardar el combo (y obtener su id si es nuevo)
    let comboId = combo.id;

    if (comboId) {
      const { error } = await this.sup.from('combos').update(datos).eq('id', comboId);
      if (error) return this.fallo('guardar combo', error.message);
    } else {
      const { data, error } = await this.sup.from('combos').insert(datos).select('id').single();
      if (error) return this.fallo('crear combo', error.message);
      comboId = data.id;
    }

    // 2. Reemplazar sus productos: borramos los anteriores y cargamos los nuevos
    const borrado = await this.sup.from('combo_productos').delete().eq('combo_id', comboId);
    if (borrado.error) return this.fallo('actualizar productos del combo', borrado.error.message);

    const filas = items.map((item) => ({ combo_id: comboId, producto_id: item.producto_id, cantidad: item.cantidad }));
    const { error } = await this.sup.from('combo_productos').insert(filas);
    if (error) return this.fallo('guardar productos del combo', error.message);

    return true;
  }

  async cambiarEstadoCombo(combo: ICombo) {
    const { error } = await this.sup.from('combos').update({ activo: !combo.activo }).eq('id', combo.id);
    return !error;
  }

  // combo_productos se borra solo (on delete cascade)
  async eliminarCombo(id: number) {
    const { error } = await this.sup.from('combos').delete().eq('id', id);
    if (error) console.log('Error al eliminar combo:', error.message);
    return !error;
  }

  private fallo(accion: string, mensaje: string) {
    console.log(`Error al ${accion}:`, mensaje);
    return false;
  }
}
