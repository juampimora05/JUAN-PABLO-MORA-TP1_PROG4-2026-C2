import { inject, Service } from '@angular/core';
import { Supabase } from './supabase.service';
import { ICupon, IRecompensa } from '../interfaces/Promociones';

/*
  PROMOCIONES (A1, A2, L2)
  - Cupón de primera compra: hay uno solo, se edita su porcentaje.
  - Cupones para mayores de 50: se crean, activan y borran.
  - Recompensas: qué se canjea y cuántos puntos cuesta.
*/
@Service()
export class PromocionService {
  private supabaseS = inject(Supabase);

  // ---------- Cupones ----------
  async obtenerCupones(): Promise<ICupon[]> {
    const { data } = await this.supabaseS.Supabase.from('cupones').select('*').order('created_at');
    return (data ?? []) as ICupon[];
  }

  async guardarCupon(cupon: Partial<ICupon>): Promise<boolean> {
    const { error } = cupon.id
      ? await this.supabaseS.Supabase.from('cupones').update(cupon).eq('id', cupon.id)
      : await this.supabaseS.Supabase.from('cupones').insert(cupon);
    if (error) console.log('Error al guardar cupón:', error.message);
    return !error;
  }

  async eliminarCupon(id: number): Promise<boolean> {
    const { error } = await this.supabaseS.Supabase.from('cupones').delete().eq('id', id);
    if (error) console.log('Error al eliminar cupón:', error.message);
    return !error;
  }

  // ---------- Recompensas ----------
  async obtenerRecompensas(): Promise<IRecompensa[]> {
    const { data } = await this.supabaseS.Supabase.from('recompensas')
      .select('*, productos(nombre)')
      .order('costo_puntos');
    return (data ?? []) as IRecompensa[];
  }

  async guardarRecompensa(recompensa: Partial<IRecompensa>): Promise<boolean> {
    const { productos, ...datos } = recompensa; // "productos" es del join, no una columna
    const { error } = datos.id
      ? await this.supabaseS.Supabase.from('recompensas').update(datos).eq('id', datos.id)
      : await this.supabaseS.Supabase.from('recompensas').insert(datos);
    if (error) console.log('Error al guardar recompensa:', error.message);
    return !error;
  }

  async eliminarRecompensa(id: number): Promise<string | null> {
    const { error } = await this.supabaseS.Supabase.from('recompensas').delete().eq('id', id);
    if (!error) return null;
    console.log('Error al eliminar recompensa:', error.message);
    // 23503: ya se canjeó (hay canjes que la referencian): mejor desactivarla
    return error.code === '23503'
      ? 'Esta recompensa ya se canjeó: desactivala en lugar de borrarla.'
      : 'No se pudo eliminar la recompensa.';
  }
}
