import { inject, Service } from '@angular/core';
import { RealtimeChannel } from '@supabase/supabase-js';

import { Supabase } from './supabase.service';
import IFuncion from '../interfaces/Funcion';
import { ICategoria, ICombo, IProducto } from '../interfaces/CandyBar';
import { ICupon, IRecompensa } from '../interfaces/Promociones';
import { claveButaca, IButaca } from '../utilidades/plantilla-sala';

// Lo que devuelve la función SQL comprar_entradas()
export interface IResultadoCompra {
  id: string; // va en el QR
  codigo: string; // para ingresar a mano
  subtotal: number;
  descuento: number;
  cupon: string | null;
  credito_usado: number;
  total: number;
  puntos_ganados: number;
  puntos_usados: number;
  canje: string | null;
  requiere_adulto: boolean;
  en_preventa: boolean;
  nombre: string;
  email: string;
}

export interface IDatosCompra {
  funcionId: number;
  butacas: IButaca[];
  productos: { producto_id: number; cantidad: number }[];
  combos: { combo_id: number; cantidad: number }[];
  nombre: string | null;
  email: string | null;
  fechaNacimiento: string | null;
  usarCredito: boolean;
  recompensaId: number | null; // canje de puntos (Fase 8)
}

// Avisos del canal en tiempo real
export interface IEscuchaButacas {
  alOcupar: (clave: string) => void; // alguien compró una butaca
  alLiberar: (clave: string) => void; // se canceló una compra
  alCambiarSelecciones: (claves: Set<string>) => void; // lo que otros están eligiendo
}

@Service()
export class CompraService {
  private supabaseS = inject(Supabase);

  // =====================================
  // FUNCIÓN con su película y sala
  // =====================================
  async obtenerFuncion(id: number): Promise<IFuncion | null> {
    const { data, error } = await this.supabaseS.Supabase.from('funciones')
      .select('*, peliculas(*), salas(id, nombre)')
      .eq('id', id)
      .single();

    if (error) {
      console.log('Error al obtener la función:', error.message);
      return null;
    }

    return data as IFuncion;
  }

  // Butacas ya vendidas de una función, como claves "F-12"
  async obtenerOcupadas(funcionId: number): Promise<Set<string>> {
    const { data, error } = await this.supabaseS.Supabase.from('compra_butacas')
      .select('fila, numero')
      .eq('funcion_id', funcionId);

    if (error) {
      console.log('Error al obtener butacas ocupadas:', error.message);
      return new Set();
    }

    return new Set((data as { fila: string; numero: number }[]).map((b) => claveButaca(b.fila, b.numero)));
  }

  // =====================================
  // CANDY BAR (productos activos, combos y categorías)
  // =====================================
  async obtenerCandy() {
    const [productos, combos, categorias] = await Promise.all([
      this.supabaseS.Supabase.from('productos').select('*').eq('activo', true).order('precio'),
      this.supabaseS.Supabase.from('combos')
        .select('*, combo_productos(cantidad, producto_id, productos(nombre))')
        .eq('activo', true)
        .order('precio'),
      this.supabaseS.Supabase.from('categorias').select('*').order('orden'),
    ]);

    return {
      productos: (productos.data ?? []) as IProducto[],
      combos: (combos.data ?? []) as ICombo[],
      categorias: (categorias.data ?? []) as ICategoria[],
    };
  }

  async obtenerCuponesActivos(): Promise<ICupon[]> {
    const { data } = await this.supabaseS.Supabase.from('cupones').select('*').eq('activo', true);
    return (data ?? []) as ICupon[];
  }

  // Recompensas activas (con el nombre del producto si es de candy)
  async obtenerRecompensas(): Promise<IRecompensa[]> {
    const { data } = await this.supabaseS.Supabase.from('recompensas')
      .select('*')
      .eq('activa', true)
      .order('costo_puntos');
    return (data ?? []) as IRecompensa[];
  }

  // =====================================
  // COMPRAR: una sola llamada a la función SQL atómica
  // =====================================
  async comprar(datos: IDatosCompra): Promise<{ resultado?: IResultadoCompra; error?: string }> {
    const { data, error } = await this.supabaseS.Supabase.rpc('comprar_entradas', {
      p_funcion_id: datos.funcionId,
      p_butacas: datos.butacas.map((b) => ({ fila: b.fila, numero: b.numero })),
      p_productos: datos.productos,
      p_combos: datos.combos,
      p_nombre: datos.nombre,
      p_email: datos.email,
      p_fecha_nacimiento: datos.fechaNacimiento,
      p_usar_credito: datos.usarCredito,
      p_recompensa_id: datos.recompensaId,
    });

    if (error) {
      return { error: this.traducirError(error.message) };
    }

    return { resultado: data as IResultadoCompra };
  }

  // Mensajes de la función SQL en palabras para el usuario
  private traducirError(mensaje: string): string {
    if (mensaje.startsWith('BUTACA_OCUPADA')) {
      return `La butaca ${mensaje.split(':')[1]} se acaba de vender. Elegí otra.`;
    }
    const errores: Record<string, string> = {
      FUNCION_NO_DISPONIBLE: 'Esta función ya no está disponible.',
      FUNCION_PASADA: 'La función ya empezó.',
      VENTA_NO_HABILITADA: 'Las entradas de esta película todavía no están a la venta.',
      EDAD_INSUFICIENTE: 'No tenés la edad necesaria para esta película.',
      CANTIDAD_BUTACAS: 'Podés comprar entre 1 y 10 butacas.',
      DATOS_COMPRADOR: 'Revisá tu nombre y tu email.',
      COMBOS_SUPERAN_ENTRADAS: 'Cada combo incluye una entrada común: elegí más butacas o menos combos.',
      COMBO_NO_DISPONIBLE: 'Uno de los combos ya no está disponible.',
      PRODUCTO_NO_DISPONIBLE: 'Uno de los productos ya no está disponible.',
      RESERVADA_LISTA_ESPERA: 'Esas butacas están reservadas por unos minutos para alguien de la lista de espera.',
      CANJE_SOLO_REGISTRADOS: 'Para canjear puntos tenés que iniciar sesión.',
      RECOMPENSA_NO_DISPONIBLE: 'Esa recompensa ya no está disponible.',
      PUNTOS_INSUFICIENTES: 'No te alcanzan los puntos para esa recompensa.',
      CANJE_SIN_ENTRADA_COMUN: 'La entrada gratis se aplica sobre una entrada común que no esté dentro de un combo.',
    };
    const clave = Object.keys(errores).find((k) => mensaje.includes(k));
    return clave ? errores[clave] : 'No se pudo completar la compra. Intentá de nuevo.';
  }

  /*
    TIEMPO REAL (clase 06)
    Un canal por función que escucha dos cosas:
     1. postgres_changes: cuando alguien COMPRA o se LIBERA una butaca.
     2. presence: qué butacas están ELIGIENDO otras personas en este momento
        (sin comprar todavía). Cada navegador "publica" su selección con track().
  */
  escucharButacas(funcionId: number, avisos: IEscuchaButacas) {
    const miClave = crypto.randomUUID();

    const canal: RealtimeChannel = this.supabaseS.Supabase.channel(`funcion-${funcionId}`, {
      config: { presence: { key: miClave } },
    });

    canal
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'compra_butacas', filter: `funcion_id=eq.${funcionId}` },
        (cambio: any) => avisos.alOcupar(claveButaca(cambio.new.fila, cambio.new.numero)),
      )
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'compra_butacas' }, (cambio: any) => {
        // Los DELETE no se pueden filtrar: revisamos que sea de esta función
        if (cambio.old?.funcion_id === funcionId) {
          avisos.alLiberar(claveButaca(cambio.old.fila, cambio.old.numero));
        }
      })
      .on('presence', { event: 'sync' }, () => {
        const estado = canal.presenceState<{ butacas: string[] }>();
        const deOtros = new Set<string>();
        for (const [clave, presencias] of Object.entries(estado)) {
          if (clave === miClave) continue;
          presencias.forEach((p) => p.butacas?.forEach((b) => deOtros.add(b)));
        }
        avisos.alCambiarSelecciones(deOtros);
      })
      .subscribe((estado) => {
        if (estado === 'SUBSCRIBED') canal.track({ butacas: [] });
      });

    return {
      // Publica las butacas que estoy eligiendo
      publicarSeleccion: (claves: string[]) => canal.track({ butacas: claves }),
      cerrar: () => this.supabaseS.Supabase.removeChannel(canal),
    };
  }
}
