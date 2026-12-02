import { inject, Service } from '@angular/core';
import { Router } from '@angular/router';
import { Supabase } from './supabase.service';
import { Auth } from './auth.service';
import { Mensajes } from './mensajes.service';

// Fila que devuelve la función SQL mis_esperas()
export interface IMiEspera {
  funcion_id: number;
  estado: 'esperando' | 'notificado';
  posicion: number | null; // solo si está esperando
  vence_en: string | null; // solo si tiene el turno
  inicio: string;
  pelicula_id: number;
  titulo: string;
  imagen: string;
  sala: string;
}

/*
  LISTA DE ESPERA (K3-K5)
  Todo pasa por funciones SQL: la base controla que la función esté agotada,
  calcula la posición y reparte los turnos de 15 minutos.
*/
@Service()
export class EsperaService {
  private supabaseS = inject(Supabase);
  private authS = inject(Auth);
  private mensajes = inject(Mensajes);
  private router = inject(Router);

  // Lo usan la cartelera y el detalle al tocar una función agotada
  async anotarseConAviso(funcionId: number) {
    if (!this.authS.perfil()) {
      this.mensajes.info('La lista de espera es para usuarios registrados. Iniciá sesión para anotarte.');
      this.router.navigateByUrl('/auth/login');
      return;
    }

    const respuesta = await this.anotarse(funcionId);

    if (respuesta.error) {
      // Si justo se liberaron butacas, lo llevamos a comprar
      if (respuesta.error.startsWith('¡Se liberaron')) {
        this.mensajes.exito(respuesta.error);
        this.router.navigate(['/comprar', funcionId]);
      } else {
        this.mensajes.error(respuesta.error);
      }
      return;
    }

    this.mensajes.exito(`Te anotaste en la lista de espera: sos el número ${respuesta.posicion}. Te avisamos si se libera una butaca.`);
  }

  // Devuelve la posición o un mensaje de error
  async anotarse(funcionId: number): Promise<{ posicion?: number; error?: string }> {
    const { data, error } = await this.supabaseS.Supabase.rpc('anotarse_espera', { p_funcion_id: funcionId });

    if (error) {
      return { error: this.traducirError(error.message) };
    }

    return { posicion: data as number };
  }

  async salir(funcionId: number): Promise<boolean> {
    const { error } = await this.supabaseS.Supabase.rpc('salir_espera', { p_funcion_id: funcionId });

    if (error) {
      console.log('Error al salir de la lista:', error.message);
      return false;
    }

    return true;
  }

  async misEsperas(): Promise<IMiEspera[]> {
    const { data, error } = await this.supabaseS.Supabase.rpc('mis_esperas');

    if (error) {
      console.log('Error al obtener listas de espera:', error.message);
      return [];
    }

    return data as IMiEspera[];
  }

  private traducirError(mensaje: string): string {
    const errores: Record<string, string> = {
      ESPERA_SOLO_REGISTRADOS: 'Iniciá sesión para anotarte en la lista de espera.',
      FUNCION_NO_DISPONIBLE: 'Esta función ya no está disponible.',
      FUNCION_PASADA: 'La función ya empezó.',
      FUNCION_NO_AGOTADA: '¡Se liberaron butacas! Ya podés comprar.',
      YA_EN_ESPERA: 'Ya estás en la lista de espera de esta función.',
    };
    const clave = Object.keys(errores).find((k) => mensaje.includes(k));
    return clave ? errores[clave] : 'No se pudo anotarte en la lista.';
  }
}
