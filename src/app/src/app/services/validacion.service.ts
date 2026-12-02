import { inject, Service } from '@angular/core';
import { Supabase } from './supabase.service';

export type TipoValidacion = 'sala' | 'candy';

// Lo que devuelven consultar_compra() y validar_compra()
export interface ICompraParaValidar {
  id: string;
  codigo: string;
  estado: 'pagada' | 'cancelada';
  comprador: string;
  titulo: string;
  clasificacion: string;
  requiere_adulto: boolean;
  inicio: string;
  fin: string;
  sala: string;
  formato: string;
  idioma: string;
  funcion_cancelada: boolean;
  tiene_candy: boolean;
  entrada_validada_en: string | null;
  candy_entregado_en: string | null;
  butacas: string[];
  candy: { nombre: string; cantidad: number }[];
}

export interface IRespuestaValidacion {
  compra?: ICompraParaValidar;
  error?: string;
}

@Service()
export class ValidacionService {
  private supabaseS = inject(Supabase);

  // Solo mira los datos (no marca nada como usado)
  async consultar(codigo: string): Promise<IRespuestaValidacion> {
    const { data, error } = await this.supabaseS.Supabase.rpc('consultar_compra', { p_codigo: codigo });
    return error ? { error: this.traducir(error.message) } : { compra: data as ICompraParaValidar };
  }

  // Marca la entrada o el candy como usados (solo la primera vez funciona)
  async validar(codigo: string, tipo: TipoValidacion): Promise<IRespuestaValidacion> {
    const { data, error } = await this.supabaseS.Supabase.rpc('validar_compra', { p_codigo: codigo, p_tipo: tipo });
    return error ? { error: this.traducir(error.message) } : { compra: data as ICompraParaValidar };
  }

  private traducir(mensaje: string): string {
    if (mensaje.includes('YA_USADA')) return `Este QR ya se usó (${mensaje.split('YA_USADA:')[1]}).`;
    const errores: Record<string, string> = {
      SIN_PERMISO: 'Tu usuario no tiene permiso para validar entradas.',
      NO_ENCONTRADA: 'No existe ninguna entrada con ese código.',
      COMPRA_CANCELADA: 'Esta compra fue cancelada: la entrada no es válida.',
      FUNCION_CANCELADA: 'La función fue cancelada.',
      FUNCION_TERMINADA: 'La función ya terminó.',
      SIN_CANDY: 'Esta compra no incluye productos del candy bar.',
    };
    const clave = Object.keys(errores).find((k) => mensaje.includes(k));
    return clave ? errores[clave] : 'No se pudo validar. Intentá de nuevo.';
  }
}
