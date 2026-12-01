import { Component, computed, ElementRef, forwardRef, inject, input, signal } from '@angular/core';
import { AbstractControl, ControlValueAccessor, NG_VALIDATORS, NG_VALUE_ACCESSOR, ValidationErrors, Validator } from '@angular/forms';
import { Icono } from '../icono/icono';

type Vista = 'dias' | 'meses' | 'anios';

interface IDia {
  numero: number;
  fecha: string; // 'YYYY-MM-DD'
  delMes: boolean; // false = día del mes anterior/siguiente (relleno)
  deshabilitado: boolean;
}

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

/*
  SELECTOR DE FECHA PROPIO (reemplaza al <input type="date">)

  - Se puede ESCRIBIR la fecha (DD/MM/AAAA): es lo más rápido.
  - O elegirla en el calendario: tocando el año se ve una grilla de
    12 años, tocando el mes una grilla de meses. Sin scroll.

  Implementa ControlValueAccessor: es la "interfaz" que Angular usa para
  conectar un componente propio con formControlName, igual que un input.
  El valor que entrega al formulario es un string 'YYYY-MM-DD'.

  Uso:
  <app-selector-fecha formControlName="cumpleanos" vistaInicial="anios" [fechaMaxima]="hoy" />
*/
@Component({
  imports: [Icono],
  selector: 'app-selector-fecha',
  styleUrl: './selector-fecha.scss',
  templateUrl: './selector-fecha.html',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => SelectorFecha),
      multi: true,
    },
    {
      // El componente también valida: avisa si la fecha está incompleta o no existe
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => SelectorFecha),
      multi: true,
    },
  ],
  host: {
    // Cierra el calendario si se hace click fuera del componente
    '(document:click)': 'clickAfuera($event)',
  },
})
export class SelectorFecha implements ControlValueAccessor, Validator {
  private elemento = inject(ElementRef);

  // ---------- INPUTS ----------
  vistaInicial = input<Vista>('dias');
  fechaMinima = input<string | null>(null);
  fechaMaxima = input<string | null>(null);
  placeholder = input('DD/MM/AAAA');
  idInput = input('');
  // Año que se muestra al abrir si todavía no hay fecha elegida
  // (para nacimiento conviene uno de hace ~25 años)
  anioInicial = input<number | null>(null);

  readonly nombresMeses = MESES;
  readonly diasSemana = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];

  // ---------- ESTADO (signals) ----------
  abierto = signal(false);
  vista = signal<Vista>('dias');
  texto = signal(''); // lo que se ve escrito en el campo
  seleccionada = signal<string | null>(null); // 'YYYY-MM-DD'
  mesVisible = signal(new Date().getMonth()); // 0 a 11
  anioVisible = signal(new Date().getFullYear());
  deshabilitado = signal(false);

  // Primer año de la grilla de 12 años
  inicioDecada = computed(() => this.anioVisible() - (this.anioVisible() % 12));
  anios = computed(() => Array.from({ length: 12 }, (_, i) => this.inicioDecada() + i));

  // Días que se dibujan en la grilla del mes (siempre 6 semanas = 42 celdas)
  dias = computed<IDia[]>(() => {
    const anio = this.anioVisible();
    const mes = this.mesVisible();

    // getDay(): 0 = domingo. Lo pasamos a lunes = 0
    const primerDia = (new Date(anio, mes, 1).getDay() + 6) % 7;
    const inicio = new Date(anio, mes, 1 - primerDia);

    return Array.from({ length: 42 }, (_, i) => {
      const fecha = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + i);
      const texto = this.aTexto(fecha);
      return {
        numero: fecha.getDate(),
        fecha: texto,
        delMes: fecha.getMonth() === mes,
        deshabilitado: this.fueraDeRango(texto),
      };
    });
  });

  hoy = this.aTexto(new Date());

  // ---------- Funciones que Angular nos pasa ----------
  private alCambiar: (valor: string) => void = () => {};
  private alTocar: () => void = () => {};

  // ===== ControlValueAccessor =====

  // Angular nos da un valor (ej: formulario.reset o setValue)
  writeValue(valor: string | null): void {
    this.seleccionada.set(valor || null);
    this.texto.set(valor ? this.aFormatoArgentino(valor) : '');

    if (valor) {
      const [a, m] = valor.split('-').map(Number);
      this.anioVisible.set(a);
      this.mesVisible.set(m - 1);
    }
  }

  registerOnChange(fn: (valor: string) => void): void {
    this.alCambiar = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.alTocar = fn;
  }

  setDisabledState(estado: boolean): void {
    this.deshabilitado.set(estado);
  }

  // ===== Validator =====
  // Angular lo llama cada vez que cambia el valor
  validate(control: AbstractControl): ValidationErrors | null {
    const escrito = this.texto();

    // Escribió algo pero no hay fecha válida elegida
    if (escrito && !this.seleccionada()) {
      return escrito.length < 10 ? { fechaIncompleta: true } : { fechaInvalida: true };
    }

    return null;
  }

  // ===== Abrir / cerrar =====
  alternar() {
    if (this.deshabilitado()) return;

    if (this.abierto()) {
      this.cerrar();
    } else {
      // Si ya hay fecha elegida, arrancamos en los días de esa fecha
      this.vista.set(this.seleccionada() ? 'dias' : this.vistaInicial());

      const anioInicial = this.anioInicial();
      if (!this.seleccionada() && anioInicial) {
        this.anioVisible.set(anioInicial);
      }
      this.abierto.set(true);
    }
  }

  cerrar() {
    if (!this.abierto()) return;
    this.abierto.set(false);
    this.alTocar();
  }

  // Al salir del campo de texto avisamos a Angular que fue "tocado"
  marcarTocado() {
    this.alTocar();
  }

  clickAfuera(evento: Event) {
    if (!this.elemento.nativeElement.contains(evento.target)) {
      this.cerrar();
    }
  }

  // ===== Escribir la fecha a mano =====
  escribir(evento: Event) {
    const input = evento.target as HTMLInputElement;

    // Nos quedamos solo con los números y armamos DD/MM/AAAA
    const numeros = input.value.replace(/\D/g, '').slice(0, 8);
    let formateado = numeros;
    if (numeros.length > 4) {
      formateado = `${numeros.slice(0, 2)}/${numeros.slice(2, 4)}/${numeros.slice(4)}`;
    } else if (numeros.length > 2) {
      formateado = `${numeros.slice(0, 2)}/${numeros.slice(2)}`;
    }

    input.value = formateado;
    this.texto.set(formateado);

    if (numeros.length === 8) {
      const dia = Number(numeros.slice(0, 2));
      const mes = Number(numeros.slice(2, 4));
      const anio = Number(numeros.slice(4));
      const fecha = new Date(anio, mes - 1, dia);

      // new Date(2025, 1, 31) "se pasa" a marzo: así detectamos fechas que no existen
      const existe = fecha.getDate() === dia && fecha.getMonth() === mes - 1;

      if (existe) {
        this.elegir(this.aTexto(fecha), false);
        return;
      }
    }

    // Incompleta o inválida: el formulario recibe vacío y
    // validate() devuelve el error que corresponde
    this.seleccionada.set(null);
    this.alCambiar('');
  }

  // ===== Navegación del calendario =====
  anterior() {
    if (this.vista() === 'anios') {
      this.anioVisible.update((a) => a - 12);
    } else if (this.vista() === 'meses') {
      this.anioVisible.update((a) => a - 1);
    } else if (this.mesVisible() === 0) {
      this.mesVisible.set(11);
      this.anioVisible.update((a) => a - 1);
    } else {
      this.mesVisible.update((m) => m - 1);
    }
  }

  siguiente() {
    if (this.vista() === 'anios') {
      this.anioVisible.update((a) => a + 12);
    } else if (this.vista() === 'meses') {
      this.anioVisible.update((a) => a + 1);
    } else if (this.mesVisible() === 11) {
      this.mesVisible.set(0);
      this.anioVisible.update((a) => a + 1);
    } else {
      this.mesVisible.update((m) => m + 1);
    }
  }

  elegirAnio(anio: number) {
    this.anioVisible.set(anio);
    this.vista.set('meses');
  }

  elegirMes(mes: number) {
    this.mesVisible.set(mes);
    this.vista.set('dias');
  }

  elegir(fecha: string, cerrarPanel = true) {
    if (this.fueraDeRango(fecha)) return;

    this.seleccionada.set(fecha);
    this.texto.set(this.aFormatoArgentino(fecha));

    // El calendario se posiciona en el mes de la fecha elegida
    const [anio, mes] = fecha.split('-').map(Number);
    this.anioVisible.set(anio);
    this.mesVisible.set(mes - 1);

    this.alCambiar(fecha);

    if (cerrarPanel) this.cerrar();
  }

  // ===== Ayudas =====
  anioDeshabilitado(anio: number): boolean {
    const min = this.fechaMinima();
    const max = this.fechaMaxima();
    return (!!min && anio < Number(min.slice(0, 4))) || (!!max && anio > Number(max.slice(0, 4)));
  }

  private fueraDeRango(fecha: string): boolean {
    const min = this.fechaMinima();
    const max = this.fechaMaxima();
    // Los strings 'YYYY-MM-DD' se pueden comparar directo
    return (!!min && fecha < min) || (!!max && fecha > max);
  }

  private aTexto(fecha: Date): string {
    const m = String(fecha.getMonth() + 1).padStart(2, '0');
    const d = String(fecha.getDate()).padStart(2, '0');
    return `${fecha.getFullYear()}-${m}-${d}`;
  }

  private aFormatoArgentino(fecha: string): string {
    const [a, m, d] = fecha.split('-');
    return `${d}/${m}/${a}`;
  }
}
