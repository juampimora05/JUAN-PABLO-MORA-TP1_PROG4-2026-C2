import { inject, Service, signal } from '@angular/core';
import { RealtimeChannel } from '@supabase/supabase-js';
import { Supabase } from './supabase.service';

export interface INotificacion {
  id: number;
  usuario_id: string;
  titulo: string;
  mensaje: string;
  enlace: string | null;
  leida: boolean;
  created_at: string;
}

/*
  NOTIFICACIONES DENTRO DE LA APP (la campanita)
  Las crea la base (cancelaciones, turnos de la lista de espera).
  Llegan en tiempo real con postgres_changes, filtradas por usuario.
  En la fase 12 la misma fila dispara además una notificación push.
*/
@Service()
export class NotificacionService {
  private supabaseS = inject(Supabase);
  private canal?: RealtimeChannel;

  lista = signal<INotificacion[]>([]);

  async cargar(usuarioId: string) {
    // Revisa turnos vencidos de listas de espera y estrenos que salieron a la venta (vencimiento "perezoso")
    await this.supabaseS.Supabase.rpc('procesar_avisos');

    const { data } = await this.supabaseS.Supabase.from('notificaciones')
      .select('*')
      .eq('usuario_id', usuarioId)
      .order('created_at', { ascending: false })
      .limit(20);

    this.lista.set((data ?? []) as INotificacion[]);
    this.escuchar(usuarioId);
  }

  private escuchar(usuarioId: string) {
    if (this.canal) return;

    this.canal = this.supabaseS.Supabase.channel(`notificaciones-${usuarioId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notificaciones', filter: `usuario_id=eq.${usuarioId}` },
        (cambio: any) => this.lista.update((actual) => [cambio.new as INotificacion, ...actual]),
      )
      .subscribe();
  }

  async marcarLeidas(usuarioId: string) {
    if (!this.lista().some((n) => !n.leida)) return;

    this.lista.update((actual) => actual.map((n) => ({ ...n, leida: true })));
    await this.supabaseS.Supabase.from('notificaciones')
      .update({ leida: true })
      .eq('usuario_id', usuarioId)
      .eq('leida', false);
  }

  // Al cerrar sesión
  detener() {
    if (this.canal) this.supabaseS.Supabase.removeChannel(this.canal);
    this.canal = undefined;
    this.lista.set([]);
  }
}
