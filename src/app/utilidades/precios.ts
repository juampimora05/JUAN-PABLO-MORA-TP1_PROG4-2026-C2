import IFuncion from '../interfaces/Funcion';
import IPelicula from '../interfaces/Pelicula';
import { ICombo, IProducto } from '../interfaces/CandyBar';
import { ICupon, IRecompensa } from '../interfaces/Promociones';
import { IButaca } from './plantilla-sala';
import { estadoVenta } from './venta';

/*
  CÁLCULO DEL RESUMEN DE COMPRA (vista previa en pantalla)
  Es la MISMA cuenta que hace la función SQL comprar_entradas().
  La base vuelve a calcular todo al pagar: lo de acá es solo para mostrar.
*/
export interface ILineaResumen {
  concepto: string;
  cantidad: number;
  unitario: number;
  total: number;
}

export interface IResumenCompra {
  lineas: ILineaResumen[];
  subtotal: number;
  cupon: ICupon | null;
  descuento: number;
  credito: number;
  total: number;
  puntos: number;
  puntosUsados: number;
  hayVip: boolean;
}

export function precioComun(funcion: IFuncion, peli: IPelicula): number {
  return estadoVenta(peli) === 'preventa' && peli.precio_preventa ? peli.precio_preventa : funcion.precio;
}

export function calcularResumen(datos: {
  funcion: IFuncion;
  pelicula: IPelicula;
  butacas: IButaca[];
  productos: Map<IProducto, number>;
  combos: Map<ICombo, number>;
  cupon: ICupon | null;
  creditoDisponible: number;
  usarCredito: boolean;
  registrado: boolean;
  recompensa?: IRecompensa | null;
  nombreProductoCanje?: string;
}): IResumenCompra {
  const comun = precioComun(datos.funcion, datos.pelicula);
  const vip = datos.butacas.filter((b) => b.tipo === 'vip').length;
  const comunes = datos.butacas.length - vip;

  const lineas: ILineaResumen[] = [];
  const agregar = (concepto: string, cantidad: number, unitario: number) => {
    if (cantidad > 0) lineas.push({ concepto, cantidad, unitario, total: cantidad * unitario });
  };

  // Cada combo "usa" una entrada común: se cobra el combo en lugar de esa entrada
  let combosConEntrada = 0;
  for (const [combo, cant] of datos.combos) {
    if (combo.incluye_entrada) combosConEntrada += cant;
  }

  agregar('Entrada común', Math.max(comunes - combosConEntrada, 0), comun);
  agregar('Entrada VIP', vip, datos.funcion.precio_vip);
  for (const [combo, cant] of datos.combos) agregar(combo.nombre, cant, combo.precio);
  for (const [producto, cant] of datos.productos) agregar(producto.nombre, cant, producto.precio);

  // Canje de puntos: va ANTES del cupón (igual que en la base)
  const recompensa = datos.registrado ? (datos.recompensa ?? null) : null;
  if (recompensa?.tipo === 'entrada' && comunes - combosConEntrada >= 1) {
    agregar('Entrada gratis (canje)', 1, -comun);
  } else if (recompensa?.tipo === 'producto') {
    agregar((datos.nombreProductoCanje ?? 'Producto') + ' (canje)', 1, 0);
  }
  const puntosUsados = recompensa ? recompensa.costo_puntos : 0;

  const subtotal = lineas.reduce((suma, l) => suma + l.total, 0);
  const descuento = datos.cupon ? Math.round(subtotal * datos.cupon.porcentaje) / 100 : 0;
  const despuesDescuento = subtotal - descuento;
  const credito = datos.usarCredito ? Math.min(datos.creditoDisponible, despuesDescuento) : 0;
  const total = despuesDescuento - credito;

  return {
    lineas,
    subtotal,
    cupon: datos.cupon,
    descuento,
    credito,
    total,
    puntos: datos.registrado ? Math.floor(total) : 0,
    puntosUsados,
    hayVip: vip > 0,
  };
}
