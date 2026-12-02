import { inject, Service, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { SwPush } from '@angular/service-worker';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { Supabase } from './supabase.service';
import { environment } from '../../environments/environment';

export type EstadoPush = 'no-soportado' | 'bloqueado' | 'inactivo' | 'activo';

/*
  NOTIFICACIONES PUSH (clase 10)
  1. SwPush.requestSubscription() pide permiso y crea la suscripción del navegador
     con nuestra clave pública VAPID.
  2. La guardamos en Supabase (tabla suscripciones_push) con el usuario logueado.
  3. La Edge Function "notificar" usa esas suscripciones para mandar los avisos.
  Solo funciona con el build de producción (el service worker no corre en ng serve).
*/
@Service()
export class PushService {
  private swPush = inject(SwPush);
  private supabaseS = inject(Supabase);
  private http = inject(HttpClient);
  private router = inject(Router);

  estado = signal<EstadoPush>('inactivo');

  constructor() {
    // Si la app está abierta y tocan la notificación, navegamos al enlace
    if (this.swPush.isEnabled) {
      this.swPush.notificationClicks.subscribe(({ notification }) => {
        const url = notification.data?.url;
        if (url) this.router.navigateByUrl(url);
      });
    }
  }

  async comprobar() {
    if (!this.swPush.isEnabled || !('Notification' in window)) {
      this.estado.set('no-soportado');
      return;
    }
    if (Notification.permission === 'denied') {
      this.estado.set('bloqueado');
      return;
    }
    const suscripcion = await firstValueFrom(this.swPush.subscription);
    this.estado.set(suscripcion ? 'activo' : 'inactivo');

    // Si el navegador ya estaba suscripto, la volvemos a guardar con el usuario actual
    if (suscripcion) await this.guardar(suscripcion);
  }

  async activar(): Promise<boolean> {
    try {
      const suscripcion = await this.swPush.requestSubscription({ serverPublicKey: environment.VAPID_PUBLIC });
      const ok = await this.guardar(suscripcion);
      this.estado.set(ok ? 'activo' : 'inactivo');
      return ok;
    } catch (e) {
      // El usuario tocó "Bloquear" en el cartel del navegador
      console.log('No se pudo suscribir:', e);
      this.estado.set(Notification.permission === 'denied' ? 'bloqueado' : 'inactivo');
      return false;
    }
  }

  async desactivar() {
    const suscripcion = await firstValueFrom(this.swPush.subscription);
    if (suscripcion) {
      await this.supabaseS.Supabase.rpc('borrar_suscripcion', { p_endpoint: suscripcion.endpoint });
      await this.swPush.unsubscribe();
    }
    this.estado.set('inactivo');
  }

  // Llama a la Edge Function con HttpClient: el interceptor agrega el token
  async probar(): Promise<number> {
    const respuesta = await firstValueFrom(
      this.http.post<{ enviadas: number }>(`${environment.SUPABASE_URL}/functions/v1/notificar`, {}),
    );
    return respuesta.enviadas;
  }

  private async guardar(suscripcion: PushSubscription): Promise<boolean> {
    const json = suscripcion.toJSON();
    const { error } = await this.supabaseS.Supabase.rpc('guardar_suscripcion', {
      p_endpoint: json.endpoint,
      p_auth: json.keys?.['auth'],
      p_p256dh: json.keys?.['p256dh'],
    });
    if (error) console.log('Error al guardar la suscripción:', error.message);
    return !error;
  }
}
