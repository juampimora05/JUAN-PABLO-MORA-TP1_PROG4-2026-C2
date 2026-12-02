import { inject, Service } from '@angular/core';
import { Supabase } from './supabase.service';

export interface IDiaFacturacion {
  dia: string; // 'YYYY-MM-DD'
  compras: number;
  entradas: number;
  productos: number;
  facturado: number;
}

export interface IPeliculaVista {
  pelicula_id: number;
  titulo: string;
  entradas: number;
}

export interface IProductoVendido {
  producto: string;
  unidades: number;
  sueltos: number;
  en_combos: number;
}

export interface ILog {
  id: number;
  accion: string;
  detalle: string | null;
  created_at: string;
  usuarios: { nombre: string; apellido: string; rol: string } | null;
}

/*
  REPORTES (A3, A5, A6, A7)
  Las cuentas las hace la base (funciones SQL con permiso "reportes"):
  Angular solo pide el rango de fechas y muestra el resultado.
*/
@Service()
export class ReporteService {
  private supabaseS = inject(Supabase);

  async facturacion(desde: string, hasta: string): Promise<IDiaFacturacion[]> {
    const { data, error } = await this.supabaseS.Supabase.rpc('reporte_facturacion', { p_desde: desde, p_hasta: hasta });
    if (error) {
      console.log('Error en reporte de facturación:', error.message);
      return [];
    }
    // numeric llega como texto: lo pasamos a número
    return (data as IDiaFacturacion[]).map((d) => ({ ...d, facturado: Number(d.facturado) }));
  }

  async peliculasMasVistas(desde: string, hasta: string): Promise<IPeliculaVista[]> {
    const { data, error } = await this.supabaseS.Supabase.rpc('peliculas_mas_vistas', { p_desde: desde, p_hasta: hasta });
    if (error) {
      console.log('Error en películas más vistas:', error.message);
      return [];
    }
    return data as IPeliculaVista[];
  }

  async productosMasVendidos(desde: string, hasta: string): Promise<IProductoVendido[]> {
    const { data, error } = await this.supabaseS.Supabase.rpc('productos_mas_vendidos', { p_desde: desde, p_hasta: hasta });
    if (error) {
      console.log('Error en productos más vendidos:', error.message);
      return [];
    }
    return data as IProductoVendido[];
  }

  // =====================================
  // LOG DE ACTIVIDAD (paginado: de a 25)
  // =====================================
  async actividad(pagina: number, accion: string, desde: string, hasta: string): Promise<{ filas: ILog[]; total: number }> {
    const porPagina = 25;
    let consulta = this.supabaseS.Supabase.from('log_actividad')
      .select('*, usuarios(nombre, apellido, rol)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(pagina * porPagina, pagina * porPagina + porPagina - 1);

    if (accion) consulta = consulta.eq('accion', accion);
    // Fechas locales de Argentina (UTC-3)
    if (desde) consulta = consulta.gte('created_at', `${desde}T00:00:00-03:00`);
    if (hasta) consulta = consulta.lte('created_at', `${hasta}T23:59:59-03:00`);

    const { data, error, count } = await consulta;
    if (error) {
      console.log('Error al leer la actividad:', error.message);
      return { filas: [], total: 0 };
    }
    return { filas: data as ILog[], total: count ?? 0 };
  }
}
