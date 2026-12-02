import { Component, computed, inject, input, OnDestroy, OnInit, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import IFuncion from '../../../interfaces/Funcion';
import IPelicula from '../../../interfaces/Pelicula';
import { ICategoria, ICombo, IProducto } from '../../../interfaces/CandyBar';
import { ICupon, IRecompensa } from '../../../interfaces/Promociones';
import { Auth } from '../../../services/auth.service';
import { CompraService, IResultadoCompra } from '../../../services/compra.service';
import { EntradaPdfService } from '../../../services/entrada-pdf.service';
import { Mensajes } from '../../../services/mensajes.service';
import { Icono } from '../../compartidos/icono/icono';
import { MapaButacas } from '../../compartidos/mapa-butacas/mapa-butacas';
import { ErrorCampo } from '../../compartidos/error-campo/error-campo';
import { SelectorFecha } from '../../compartidos/selector-fecha/selector-fecha';
import { ImagenRespaldo } from '../../../directivas/imagen-respaldo';
import { claveButaca, IButaca } from '../../../utilidades/plantilla-sala';
import { calcularResumen, precioComun } from '../../../utilidades/precios';
import { edadMinima, estadoVenta, puedeComprarPorEdad } from '../../../utilidades/venta';
import { hoyTexto } from '../../../utilidades/fechas';
import { calcularEdad, digitosExactos, edadEntre, fechaNoFutura, soloLetras, vencimientoValido } from '../../../validadores/validadores';

type Paso = 1 | 2 | 3 | 4;

const MAXIMO_BUTACAS = 10;

/*
  COMPRA DE ENTRADAS  (/comprar/:id)
  1. Butacas: mapa en tiempo real (ocupadas y las que otros están eligiendo).
  2. Candy: combos destacados y productos.
  3. Pago: datos, cupón automático, crédito y tarjeta (simulada).
  4. Entrada: QR en pantalla y PDF para descargar.
  La compra real la hace la función SQL comprar_entradas() en una sola transacción.
*/
@Component({
  imports: [ReactiveFormsModule, RouterLink, DatePipe, CurrencyPipe, Icono, MapaButacas, ErrorCampo, SelectorFecha, ImagenRespaldo],
  selector: 'app-compra',
  styleUrl: './compra.scss',
  templateUrl: './compra.html',
})
export class Compra implements OnInit, OnDestroy {
  authS = inject(Auth);
  private compraS = inject(CompraService);
  private pdfS = inject(EntradaPdfService);
  private mensajes = inject(Mensajes);
  private router = inject(Router);

  // /comprar/:id
  id = input.required<string>();

  readonly pasos = [
    { numero: 1, nombre: 'Butacas' },
    { numero: 2, nombre: 'Candy' },
    { numero: 3, nombre: 'Pago' },
    { numero: 4, nombre: 'Tu entrada' },
  ];
  readonly maximo = MAXIMO_BUTACAS;
  readonly hoy = hoyTexto();

  // ---------- Estado ----------
  cargando = signal(true);
  paso = signal<Paso>(1);
  funcion = signal<IFuncion | null>(null);
  ocupadas = signal(new Set<string>());
  eligiendoOtros = signal(new Set<string>());
  elegidas = signal<IButaca[]>([]);
  productos = signal<IProducto[]>([]);
  combos = signal<ICombo[]>([]);
  categorias = signal<ICategoria[]>([]);
  cupones = signal<ICupon[]>([]);
  cantProductos = signal(new Map<number, number>());
  cantCombos = signal(new Map<number, number>());
  usarCredito = signal(false);
  recompensas = signal<IRecompensa[]>([]);
  recompensaId = signal<number | null>(null); // canje de puntos elegido
  procesando = signal(false);
  resultado = signal<IResultadoCompra | null>(null);
  qr = signal<string | null>(null);

  private canal?: { publicarSeleccion: (claves: string[]) => void; cerrar: () => void };

  // ---------- Calculados ----------
  pelicula = computed(() => this.funcion()?.peliculas ?? null);
  clavesElegidas = computed(() => new Set(this.elegidas().map((b) => claveButaca(b.fila, b.numero))));
  hayVip = computed(() => this.elegidas().some((b) => b.tipo === 'vip'));
  comunesElegidas = computed(() => this.elegidas().filter((b) => b.tipo !== 'vip').length);

  combosElegidos = computed(() => [...this.cantCombos().values()].reduce((a, b) => a + b, 0));

  // El anónimo declara su fecha de nacimiento si la película es +13 / +18
  pideFechaNacimiento = computed(() => !this.authS.perfil() && !!this.pelicula() && edadMinima(this.pelicula()!.clasificacion) > 0);

  // Mejor cupón para el usuario registrado (la base hace la misma elección)
  cupon = computed<ICupon | null>(() => {
    const perfil = this.authS.perfil();
    if (!perfil) return null;

    const edad = perfil.cumpleanos ? calcularEdad(perfil.cumpleanos) : 0;
    const aplicables = this.cupones().filter(
      (c) => (c.tipo === 'primera_compra' && !perfil.primera_compra_usada) || (c.tipo === 'mayores_50' && edad >= 50),
    );

    return aplicables.sort((a, b) => b.porcentaje - a.porcentaje)[0] ?? null;
  });

  // ---------- Canje de puntos ----------
  recompensaElegida = computed(() => this.recompensas().find((r) => r.id === this.recompensaId()) ?? null);

  // La entrada gratis necesita una entrada común que no esté dentro de un combo
  puedeCanjear(r: IRecompensa): boolean {
    const puntos = this.authS.perfil()?.puntos ?? 0;
    if (puntos < r.costo_puntos) return false;
    if (r.tipo === 'entrada') return this.comunesElegidas() - this.combosElegidos() >= 1;
    return true;
  }

  nombreProducto(id: number | null) {
    return this.productos().find((p) => p.id === id)?.nombre ?? 'Producto';
  }

  elegirRecompensa(r: IRecompensa) {
    this.recompensaId.set(this.recompensaId() === r.id ? null : r.id!);
  }

  resumen = computed(() => {
    const funcion = this.funcion();
    const peli = this.pelicula();
    if (!funcion || !peli) return null;

    const productos = new Map<IProducto, number>();
    for (const p of this.productos()) {
      const cant = this.cantProductos().get(p.id!) ?? 0;
      if (cant > 0) productos.set(p, cant);
    }

    const combos = new Map<ICombo, number>();
    for (const c of this.combos()) {
      const cant = this.cantCombos().get(c.id!) ?? 0;
      if (cant > 0) combos.set(c, cant);
    }

    return calcularResumen({
      funcion,
      pelicula: peli,
      butacas: this.elegidas(),
      productos,
      combos,
      cupon: this.cupon(),
      creditoDisponible: this.authS.perfil()?.credito ?? 0,
      usarCredito: this.usarCredito(),
      registrado: !!this.authS.perfil(),
      recompensa: this.recompensaElegida(),
      nombreProductoCanje: this.nombreProducto(this.recompensaElegida()?.producto_id ?? null),
    });
  });

  precioComun = computed(() => (this.funcion() && this.pelicula() ? precioComun(this.funcion()!, this.pelicula()!) : 0));

  // ---------- Formularios ----------
  formDatos = new FormGroup({
    nombre: new FormControl('', [Validators.required, Validators.minLength(3)]),
    email: new FormControl('', [Validators.required, Validators.email]),
    fechaNacimiento: new FormControl<string | null>(null),
  });

  // Pago simulado: mismas validaciones que el ejemplo de tarjeta de la clase 04
  formTarjeta = new FormGroup({
    titular: new FormControl('', [Validators.required, soloLetras()]),
    numero: new FormControl('', [Validators.required, digitosExactos(16)]),
    vencimiento: new FormControl('', [Validators.required, vencimientoValido()]),
    cvv: new FormControl('', [Validators.required, digitosExactos(3)]),
  });

  // =====================================================
  // INICIO
  // =====================================================
  async ngOnInit() {
    const funcionId = Number(this.id());

    const [funcion, ocupadas, candy, cupones, recompensas, perfil] = await Promise.all([
      this.compraS.obtenerFuncion(funcionId),
      this.compraS.obtenerOcupadas(funcionId),
      this.compraS.obtenerCandy(),
      this.compraS.obtenerCuponesActivos(),
      this.compraS.obtenerRecompensas(),
      this.authS.cargarPerfil(),
    ]);

    // ¿Se puede comprar esta función?
    const motivo = this.motivoNoDisponible(funcion);
    if (motivo) {
      this.mensajes.error(motivo);
      this.router.navigate(funcion?.pelicula_id ? ['/pelicula', funcion.pelicula_id] : ['/home']);
      return;
    }

    this.funcion.set(funcion);
    this.ocupadas.set(ocupadas);
    this.productos.set(candy.productos);
    this.combos.set(candy.combos);
    this.categorias.set(candy.categorias);
    this.cupones.set(cupones);
    this.recompensas.set(recompensas);

    // Datos del comprador: si está logueado, ya los tenemos
    if (perfil) {
      this.formDatos.patchValue({ nombre: `${perfil.nombre} ${perfil.apellido}`, email: perfil.email });
      this.usarCredito.set(perfil.credito > 0);
    }

    if (this.pideFechaNacimiento()) {
      const minima = edadMinima(this.pelicula()!.clasificacion);
      this.formDatos.controls.fechaNacimiento.setValidators([Validators.required, fechaNoFutura(), edadEntre(minima, 120)]);
    }

    // Tiempo real: butacas que se venden y las que otros están eligiendo
    this.canal = this.compraS.escucharButacas(funcionId, {
      alOcupar: (clave) => this.alOcuparseButaca(clave),
      alLiberar: (clave) =>
        this.ocupadas.update((actual) => {
          const nueva = new Set(actual);
          nueva.delete(clave);
          return nueva;
        }),
      alCambiarSelecciones: (claves) => this.eligiendoOtros.set(claves),
    });

    this.cargando.set(false);
  }

  ngOnDestroy() {
    this.canal?.cerrar();
  }

  private motivoNoDisponible(funcion: IFuncion | null): string | null {
    if (!funcion || funcion.cancelada) return 'Esta función no está disponible.';
    if (new Date(funcion.inicio) <= new Date()) return 'La función ya empezó.';

    const peli = funcion.peliculas as IPelicula;
    if (estadoVenta(peli) === 'proximamente') return 'Las entradas de esta película todavía no están a la venta.';

    const perfil = this.authS.perfil();
    if (perfil && !puedeComprarPorEdad(perfil.cumpleanos, peli.clasificacion)) {
      return `Esta película es para mayores de ${edadMinima(peli.clasificacion)} años.`;
    }

    return null;
  }

  // =====================================================
  // PASO 1: BUTACAS
  // =====================================================
  tocarButaca(butaca: IButaca) {
    const clave = claveButaca(butaca.fila, butaca.numero);

    if (this.clavesElegidas().has(clave)) {
      this.elegidas.update((lista) => lista.filter((b) => claveButaca(b.fila, b.numero) !== clave));
    } else {
      if (this.elegidas().length >= MAXIMO_BUTACAS) {
        this.mensajes.info(`Podés elegir hasta ${MAXIMO_BUTACAS} butacas por compra.`);
        return;
      }
      this.elegidas.update((lista) => [...lista, butaca]);
    }

    // Avisamos a los demás qué butacas estamos eligiendo
    this.canal?.publicarSeleccion([...this.clavesElegidas()]);
  }

  // Alguien compró una butaca: si era una de las mías, la saco
  private alOcuparseButaca(clave: string) {
    this.ocupadas.update((actual) => new Set(actual).add(clave));

    if (this.clavesElegidas().has(clave) && this.paso() < 4) {
      this.elegidas.update((lista) => lista.filter((b) => claveButaca(b.fila, b.numero) !== clave));
      this.mensajes.error(`La butaca ${clave} se acaba de vender. Elegí otra.`);
      this.paso.set(1);
    }
  }

  // =====================================================
  // PASO 2: CANDY
  // =====================================================
  cantidadProducto(p: IProducto) {
    return this.cantProductos().get(p.id!) ?? 0;
  }

  cantidadCombo(c: ICombo) {
    return this.cantCombos().get(c.id!) ?? 0;
  }

  cambiarProducto(p: IProducto, delta: number) {
    this.cantProductos.update((mapa) => {
      const nuevo = new Map(mapa);
      nuevo.set(p.id!, Math.max(0, Math.min(20, (nuevo.get(p.id!) ?? 0) + delta)));
      return nuevo;
    });
  }

  cambiarCombo(c: ICombo, delta: number) {
    // Cada combo incluye una entrada común: no puede haber más combos que entradas comunes
    if (delta > 0 && c.incluye_entrada && this.combosElegidos() >= this.comunesElegidas()) {
      this.mensajes.info('Cada combo incluye una entrada común: elegí más butacas para sumar otro combo.');
      return;
    }

    this.cantCombos.update((mapa) => {
      const nuevo = new Map(mapa);
      nuevo.set(c.id!, Math.max(0, (nuevo.get(c.id!) ?? 0) + delta));
      return nuevo;
    });
  }

  productosDe(categoria: ICategoria) {
    return this.productos().filter((p) => p.categoria_id === categoria.id);
  }

  descripcionCombo(c: ICombo) {
    const items = (c.combo_productos ?? []).map((cp) => `${cp.cantidad} ${cp.productos?.nombre}`);
    return [c.incluye_entrada ? '1 entrada común' : null, ...items].filter(Boolean).join(' + ');
  }

  // =====================================================
  // NAVEGACIÓN ENTRE PASOS
  // =====================================================
  irAPaso(paso: Paso) {
    if (paso >= 2 && this.elegidas().length === 0) {
      this.mensajes.error('Elegí al menos una butaca.');
      return;
    }
    if (paso >= 3 && this.combosElegidos() > this.comunesElegidas()) {
      this.mensajes.error('Hay más combos que entradas comunes.');
      return;
    }
    this.paso.set(paso);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ---------- Formato de la tarjeta mientras se escribe ----------
  formatearNumero(evento: Event) {
    const input = evento.target as HTMLInputElement;
    const digitos = input.value.replace(/\D/g, '').slice(0, 16);
    const conEspacios = digitos.replace(/(\d{4})(?=\d)/g, '$1 ');
    this.formTarjeta.controls.numero.setValue(conEspacios);
  }

  formatearVencimiento(evento: Event) {
    const input = evento.target as HTMLInputElement;
    const digitos = input.value.replace(/\D/g, '').slice(0, 4);
    this.formTarjeta.controls.vencimiento.setValue(digitos.length > 2 ? `${digitos.slice(0, 2)}/${digitos.slice(2)}` : digitos);
  }

  // =====================================================
  // PASO 3: PAGAR
  // =====================================================
  async pagar() {
    const resumen = this.resumen();
    if (!resumen) return;

    // La tarjeta solo hace falta si queda algo por pagar (el crédito puede cubrir todo)
    const necesitaTarjeta = resumen.total > 0;

    if (this.formDatos.invalid || (necesitaTarjeta && this.formTarjeta.invalid)) {
      this.formDatos.markAllAsTouched();
      this.formTarjeta.markAllAsTouched();
      this.mensajes.error('Revisá los datos marcados.');
      return;
    }

    // Si el canje elegido dejó de aplicar (por ejemplo, se sumó un combo), avisamos
    const canje = this.recompensaElegida();
    if (canje && !this.puedeCanjear(canje)) {
      this.mensajes.error('El canje elegido ya no aplica a esta compra. Quitalo o cambiá las butacas.');
      return;
    }

    this.procesando.set(true);

    const datos = this.formDatos.getRawValue();
    const respuesta = await this.compraS.comprar({
      funcionId: this.funcion()!.id!,
      butacas: this.elegidas(),
      productos: [...this.cantProductos()].filter(([, c]) => c > 0).map(([producto_id, cantidad]) => ({ producto_id, cantidad })),
      combos: [...this.cantCombos()].filter(([, c]) => c > 0).map(([combo_id, cantidad]) => ({ combo_id, cantidad })),
      nombre: datos.nombre,
      email: datos.email,
      fechaNacimiento: datos.fechaNacimiento,
      usarCredito: this.usarCredito(),
      recompensaId: this.authS.perfil() ? this.recompensaId() : null,
    });

    this.procesando.set(false);

    if (respuesta.error) {
      this.mensajes.error(respuesta.error);

      // Si se vendió una butaca, actualizamos el mapa y volvemos al paso 1
      if (respuesta.error.includes('se acaba de vender')) {
        this.ocupadas.set(await this.compraS.obtenerOcupadas(this.funcion()!.id!));
        this.elegidas.update((lista) => lista.filter((b) => !this.ocupadas().has(claveButaca(b.fila, b.numero))));
        this.paso.set(1);
      }
      return;
    }

    // ¡Listo!
    this.resultado.set(respuesta.resultado!);
    this.qr.set(await this.pdfS.generarQr(respuesta.resultado!.id));
    this.canal?.publicarSeleccion([]);
    this.paso.set(4);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    this.mensajes.exito('¡Compra confirmada! Tu entrada está lista.');

    // Los puntos y el crédito cambiaron
    if (this.authS.perfil()) await this.authS.recargarPerfil();
  }

  // =====================================================
  // PASO 4: ENTRADA
  // =====================================================
  candyComprado() {
    const items: { nombre: string; cantidad: number }[] = [];
    for (const c of this.combos()) if (this.cantidadCombo(c) > 0) items.push({ nombre: c.nombre, cantidad: this.cantidadCombo(c) });
    for (const p of this.productos()) if (this.cantidadProducto(p) > 0) items.push({ nombre: p.nombre, cantidad: this.cantidadProducto(p) });
    return items;
  }

  async descargarPdf() {
    await this.pdfS.descargar({
      compra: this.resultado()!,
      funcion: this.funcion()!,
      butacas: this.elegidas(),
      candy: this.candyComprado(),
    });
  }

  nombreButaca(b: IButaca) {
    return `${b.fila}${b.numero}`;
  }
}
