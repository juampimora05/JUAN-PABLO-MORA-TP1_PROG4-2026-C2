import { inject, Service } from '@angular/core';
import { Supabase } from './supabase.service';
import IFuncion, { Formato, Idioma } from '../interfaces/Funcion';

// Lo que devuelve la función SQL programar_funciones (una fila por horario)
export interface IResultadoProgramacion {
  horario: string;
  sala_asignada: number | null;
  sala_nombre: string | null;
  creada: boolean;
  motivo: string | null;
}

export interface IDatosProgramacion {
  pelicula_id: number;
  inicios: Date[];
  formato: Formato;
  idioma: Idioma;
  precio: number;
  precio_vip: number;
}

export interface IOcupacion {
  vendidas: number;
  reservadas: number;
  en_espera: number;
}

// Lo que devuelve cancelar_funcion()
export interface IResultadoCancelacion {
  compras: number;
  acreditado: number;
  anonimas: number;
  en_espera: number;
}

@Service()
export class FuncionService {
  private supabaseS = inject(Supabase);

  // Traemos la función junto con su película y su sala (join de Supabase)
  private readonly columnas =
    '*, peliculas(id, titulo, duracion, imagen, clasificacion), salas(id, nombre)';

  // =====================================
  // FUNCIONES ENTRE DOS FECHAS
  // =====================================
  async obtenerFunciones(desde: Date, hasta: Date): Promise<IFuncion[]> {
    const { data, error } = await this.supabaseS.Supabase.from('funciones')
      .select(this.columnas)
      .gte('inicio', desde.toISOString())
      .lt('inicio', hasta.toISOString())
      .order('inicio', { ascending: true });

    if (error) {
      console.log('Error al obtener funciones:', error.message);
      return [];
    }

    return data as IFuncion[];
  }

  // =====================================
  // PRÓXIMAS FUNCIONES DE UNA PELÍCULA (cartelera pública)
  // =====================================
  async obtenerProximasDePelicula(peliculaId: number): Promise<IFuncion[]> {
    const { data, error } = await this.supabaseS.Supabase.from('funciones')
      .select(this.columnas)
      .eq('pelicula_id', peliculaId)
      .eq('cancelada', false)
      .gte('inicio', new Date().toISOString())
      .order('inicio', { ascending: true });

    if (error) {
      console.log('Error al obtener funciones de la película:', error.message);
      return [];
    }

    return data as IFuncion[];
  }

  // =====================================
  // OCUPACIÓN POR FUNCIÓN (vista funciones_ventas)
  // vendidas: butacas compradas
  // reservadas: butacas guardadas 15 minutos para alguien de la lista de espera
  // en_espera: personas esperando lugar
  // =====================================
  async obtenerOcupacion(ids: number[]): Promise<Map<number, IOcupacion>> {
    const ocupacion = new Map<number, IOcupacion>();
    if (ids.length === 0) return ocupacion;

    const { data, error } = await this.supabaseS.Supabase.from('funciones_ventas')
      .select('*')
      .in('funcion_id', ids);

    if (error) {
      console.log('Error al obtener ventas:', error.message);
      return ocupacion;
    }

    for (const fila of data as (IOcupacion & { funcion_id: number })[]) {
      ocupacion.set(fila.funcion_id, { vendidas: fila.vendidas, reservadas: fila.reservadas ?? 0, en_espera: fila.en_espera ?? 0 });
    }

    return ocupacion;
  }

  // Para la cartelera: butacas que NO se pueden comprar (vendidas + reservadas por turnos)
  async obtenerVendidas(ids: number[]): Promise<Map<number, number>> {
    const ocupacion = await this.obtenerOcupacion(ids);
    const vendidas = new Map<number, number>();
    for (const [id, o] of ocupacion) vendidas.set(id, o.vendidas + o.reservadas);
    return vendidas;
  }

  // =====================================
  // PROGRAMAR (asignación automática de sala en la base)
  // .rpc() llama a una función SQL de Supabase
  // =====================================
  async programar(datos: IDatosProgramacion): Promise<IResultadoProgramacion[] | null> {
    const { data, error } = await this.supabaseS.Supabase.rpc('programar_funciones', {
      p_pelicula_id: datos.pelicula_id,
      p_inicios: datos.inicios.map((fecha) => fecha.toISOString()),
      p_formato: datos.formato,
      p_idioma: datos.idioma,
      p_precio: datos.precio,
      p_precio_vip: datos.precio_vip,
    });

    if (error) {
      console.log('Error al programar funciones:', error.message);
      return null;
    }

    return data as IResultadoProgramacion[];
  }

  // =====================================
  // EDITAR (formato, idioma y precios; el horario y la sala no se tocan)
  // =====================================
  async editar(id: number, cambios: Pick<IFuncion, 'formato' | 'idioma' | 'precio' | 'precio_vip'>) {
    const { error } = await this.supabaseS.Supabase.from('funciones').update(cambios).eq('id', id);

    if (error) {
      console.log('Error al editar función:', error.message);
      return false;
    }

    return true;
  }

  // =====================================
  // CANCELAR una función (F5): función SQL atómica.
  // Todas las compras pasan a crédito, se liberan las butacas y se avisa.
  // =====================================
  async cancelar(id: number, motivo: string | null = null): Promise<IResultadoCancelacion | null> {
    const { data, error } = await this.supabaseS.Supabase.rpc('cancelar_funcion', {
      p_funcion_id: id,
      p_motivo: motivo,
    });

    if (error) {
      console.log('Error al cancelar función:', error.message);
      return null;
    }

    return data as IResultadoCancelacion;
  }

  // =====================================
  // ELIMINAR (la base no deja si tiene compras)
  // =====================================
  async eliminar(id: number) {
    const { error } = await this.supabaseS.Supabase.from('funciones').delete().eq('id', id);

    if (error) {
      console.log('Error al eliminar función:', error.message);
      return false;
    }

    return true;
  }
}
