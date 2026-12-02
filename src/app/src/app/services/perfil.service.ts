import { inject, Service } from '@angular/core';

import { Supabase } from './supabase.service';
import ICompra from '../interfaces/Compra';
import { ICanje, IMovimientoCredito, IRecompensa } from '../interfaces/Promociones';
import { IPropuesta, IResena } from '../interfaces/Comunidad';

/*
  PERFIL DEL CLIENTE
  Todo lo que se lee acá está protegido por RLS: cada usuario ve SOLO lo suyo
  (compras, canjes, movimientos de crédito, propuestas). Por eso no hace falta
  filtrar por usuario_id para la seguridad, pero lo filtramos igual porque el
  admin y el empleado también pueden leer compras de otros.
*/
@Service()
export class PerfilService {
  private supabaseS = inject(Supabase);

  // Compras con todo lo necesario para mostrar la entrada (y volver a bajar el PDF)
  async obtenerCompras(usuarioId: string): Promise<ICompra[]> {
    const { data, error } = await this.supabaseS.Supabase.from('compras')
      .select('*, compra_butacas(fila, numero, tipo, precio), compra_productos(*), funciones(*, peliculas(*), salas(id, nombre))')
      .eq('usuario_id', usuarioId)
      .order('created_at', { ascending: false });

    if (error) {
      console.log('Error al obtener compras:', error.message);
      return [];
    }

    return data as ICompra[];
  }

  // Mis reseñas (para mostrar las estrellas en "Ya vistas")
  async obtenerMisResenas(usuarioId: string): Promise<IResena[]> {
    const { data } = await this.supabaseS.Supabase.from('resenas').select('*').eq('usuario_id', usuarioId);
    return (data ?? []) as IResena[];
  }

  // =====================================
  // CANCELAR UNA COMPRA (K1): hasta 2 horas antes, vuelve como crédito
  // =====================================
  async cancelarCompra(compraId: string): Promise<{ credito?: number; error?: string }> {
    const { data, error } = await this.supabaseS.Supabase.rpc('cancelar_compra', { p_compra_id: compraId });

    if (error) {
      const errores: Record<string, string> = {
        FUERA_DE_PLAZO: 'Solo se puede cancelar hasta 2 horas antes de la función.',
        YA_USADA: 'La entrada o el candy ya se usaron: no se puede cancelar.',
        YA_CANCELADA: 'Esta compra ya estaba cancelada.',
      };
      const clave = Object.keys(errores).find((k) => error.message.includes(k));
      return { error: clave ? errores[clave] : 'No se pudo cancelar la compra.' };
    }

    return { credito: Number(data) };
  }

  // =====================================
  // PUNTOS
  // =====================================
  async obtenerRecompensas(): Promise<IRecompensa[]> {
    const { data } = await this.supabaseS.Supabase.from('recompensas')
      .select('*, productos(nombre)')
      .eq('activa', true)
      .order('costo_puntos');
    return (data ?? []) as IRecompensa[];
  }

  async obtenerCanjes(usuarioId: string): Promise<ICanje[]> {
    const { data } = await this.supabaseS.Supabase.from('canjes')
      .select('*')
      .eq('usuario_id', usuarioId)
      .order('created_at', { ascending: false });
    return (data ?? []) as ICanje[];
  }

  // =====================================
  // CRÉDITO
  // =====================================
  async obtenerMovimientosCredito(usuarioId: string): Promise<IMovimientoCredito[]> {
    const { data } = await this.supabaseS.Supabase.from('movimientos_credito')
      .select('*')
      .eq('usuario_id', usuarioId)
      .order('created_at', { ascending: false });
    return (data ?? []) as IMovimientoCredito[];
  }

  // =====================================
  // PROPUESTAS (una pendiente a la vez: lo controla un índice único en la base)
  // =====================================
  async obtenerPropuestas(usuarioId: string): Promise<IPropuesta[]> {
    const { data } = await this.supabaseS.Supabase.from('propuestas')
      .select('*')
      .eq('usuario_id', usuarioId)
      .order('created_at', { ascending: false });
    return (data ?? []) as IPropuesta[];
  }

  async proponer(propuesta: Omit<IPropuesta, 'id' | 'estado' | 'created_at'>): Promise<string | null> {
    const { error } = await this.supabaseS.Supabase.from('propuestas').insert(propuesta);

    if (error) {
      console.log('Error al proponer:', error.message);
      // 23505 = viola un índice único: ya tiene una propuesta pendiente
      return error.code === '23505'
        ? 'Ya tenés una propuesta pendiente. Esperá la respuesta para enviar otra.'
        : 'No se pudo enviar la propuesta.';
    }

    return null;
  }
}
