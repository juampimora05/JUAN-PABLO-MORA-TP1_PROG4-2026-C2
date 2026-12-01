import { inject, Service } from '@angular/core';
import { Supabase } from './supabase.service';
import { IPuntaje } from '../interfaces/Pelicula';

export interface IResenaPublica {
  id: number;
  pelicula_id: number;
  usuario_id: string;
  estrellas: number;
  comentario: string | null;
  created_at: string;
  autor: string; // "Ana P."
}

@Service()
export class ResenaService {
  private supabaseS = inject(Supabase);

  // Reseñas de una película (vista que muestra solo nombre + inicial)
  async obtenerDePelicula(peliculaId: number): Promise<IResenaPublica[]> {
    const { data, error } = await this.supabaseS.Supabase.from('resenas_publicas')
      .select('*')
      .eq('pelicula_id', peliculaId)
      .order('created_at', { ascending: false });

    if (error) {
      console.log('Error al obtener reseñas:', error.message);
      return [];
    }

    return data as IResenaPublica[];
  }

  // Promedio de todas las películas: Map id -> puntaje
  async obtenerPuntajes(): Promise<Map<number, IPuntaje>> {
    const puntajes = new Map<number, IPuntaje>();
    const { data, error } = await this.supabaseS.Supabase.from('peliculas_puntaje').select('*');

    if (error) {
      console.log('Error al obtener puntajes:', error.message);
      return puntajes;
    }

    for (const p of data as IPuntaje[]) puntajes.set(p.pelicula_id, p);
    return puntajes;
  }

  // Crea o actualiza la reseña del usuario (una por película)
  async guardar(peliculaId: number, usuarioId: string, estrellas: number, comentario: string) {
    const { error } = await this.supabaseS.Supabase.from('resenas').upsert(
      { pelicula_id: peliculaId, usuario_id: usuarioId, estrellas, comentario: comentario || null },
      { onConflict: 'pelicula_id,usuario_id' },
    );

    if (error) {
      console.log('Error al guardar reseña:', error.message);
      return false;
    }

    return true;
  }

  async eliminar(id: number) {
    const { error } = await this.supabaseS.Supabase.from('resenas').delete().eq('id', id);

    if (error) {
      console.log('Error al eliminar reseña:', error.message);
      return false;
    }

    return true;
  }
}
