import { inject, Service } from '@angular/core';
import { Supabase } from './supabase.service';

// Alertas de "Próximamente": el usuario pide que le avisen
// cuando una película salga a la venta (la notificación push es la fase 12)
@Service()
export class AlertaService {
  private supabaseS = inject(Supabase);

  // Ids de las películas que el usuario tiene con alerta
  async obtenerMias(usuarioId: string): Promise<Set<number>> {
    const { data, error } = await this.supabaseS.Supabase.from('alertas_estreno')
      .select('pelicula_id')
      .eq('usuario_id', usuarioId);

    if (error) {
      console.log('Error al obtener alertas:', error.message);
      return new Set();
    }

    return new Set((data as { pelicula_id: number }[]).map((a) => a.pelicula_id));
  }

  async activar(peliculaId: number, usuarioId: string) {
    const { error } = await this.supabaseS.Supabase.from('alertas_estreno').insert({
      pelicula_id: peliculaId,
      usuario_id: usuarioId,
    });
    return !error;
  }

  async desactivar(peliculaId: number, usuarioId: string) {
    const { error } = await this.supabaseS.Supabase.from('alertas_estreno')
      .delete()
      .eq('pelicula_id', peliculaId)
      .eq('usuario_id', usuarioId);
    return !error;
  }

  // La cartelera la llama al abrirse (también los invitados): la base revisa si alguna
  // película con alertas salió a la venta y si venció algún turno de lista de espera.
  async procesarAvisos() {
    await this.supabaseS.Supabase.rpc('procesar_avisos');
  }
}
