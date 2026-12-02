import { inject, Service } from '@angular/core';
import { Supabase } from './supabase.service';
import { IPropuesta } from '../interfaces/Comunidad';

export interface IPropuestaAdmin extends IPropuesta {
  usuarios: { nombre: string; apellido: string; email: string } | null;
}

/*
  PROPUESTAS DE PELÍCULAS (P9, A9)
  Al responder, un trigger de la base avisa al cliente y deja el registro en el log.
*/
@Service()
export class PropuestaService {
  private supabaseS = inject(Supabase);

  async obtenerTodas(): Promise<IPropuestaAdmin[]> {
    const { data, error } = await this.supabaseS.Supabase.from('propuestas')
      .select('*, usuarios(nombre, apellido, email)')
      .order('created_at', { ascending: false });
    if (error) {
      console.log('Error al obtener propuestas:', error.message);
      return [];
    }
    return data as IPropuestaAdmin[];
  }

  async contarPendientes(): Promise<number> {
    const { count } = await this.supabaseS.Supabase.from('propuestas')
      .select('id', { count: 'exact', head: true })
      .eq('estado', 'pendiente');
    return count ?? 0;
  }

  async responder(id: number, estado: 'aceptada' | 'rechazada'): Promise<boolean> {
    const { error } = await this.supabaseS.Supabase.from('propuestas').update({ estado }).eq('id', id);
    if (error) {
      console.log('Error al responder propuesta:', error.message);
      return false;
    }
    return true;
  }
}
