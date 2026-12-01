import { Component, computed, inject, OnDestroy, OnInit, output, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';

import IPelicula from '../../../../interfaces/Pelicula';
import { Formato, Idioma } from '../../../../interfaces/Funcion';
import { PeliculaService } from '../../../../services/pelicula.service';
import { FuncionService, IResultadoProgramacion } from '../../../../services/funcion.service';
import { Mensajes } from '../../../../services/mensajes.service';
import { ErrorCampo } from '../../../compartidos/error-campo/error-campo';
import { Icono } from '../../../compartidos/icono/icono';
import { SelectorFecha } from '../../../compartidos/selector-fecha/selector-fecha';
import { DuracionPipe } from '../../../../pipes/duracion-pipe';
import { minimoUno, rangoDeFechas } from '../../../../validadores/validadores';
import { DIAS_SEMANA, generarInicios, HORARIOS, hoyTexto } from '../../../../utilidades/fechas';

/*
  PROGRAMAR FUNCIONES (consigna del 06/02)
  "Quiero que una película se proyecte los lunes, martes y viernes a las 18 hs.
   La sala se asigna automáticamente."

  1. El admin elige película, días de la semana, horarios y rango de fechas.
  2. Angular arma la lista de horarios (generarInicios) y muestra cuántas funciones son.
  3. La función SQL programar_funciones asigna la sala de cada una.
  4. Se muestra el resultado: en qué sala quedó cada una o por qué no se pudo.
*/
@Component({
  imports: [ReactiveFormsModule, DatePipe, CurrencyPipe, ErrorCampo, Icono, SelectorFecha, DuracionPipe],
  selector: 'app-programar-funciones',
  styleUrl: './programar-funciones.scss',
  templateUrl: './programar-funciones.html',
})
export class ProgramarFunciones implements OnInit, OnDestroy {
  private peliculaS = inject(PeliculaService);
  private funcionS = inject(FuncionService);
  private mensajes = inject(Mensajes);

  // Avisa al componente padre que hay que volver al listado
  terminado = output<void>();

  readonly formatos: Formato[] = ['2D', '3D', '4D', '5D'];
  readonly idiomas: Idioma[] = ['Castellano', 'Subtitulada'];
  readonly diasSemana = DIAS_SEMANA;
  readonly horarios = HORARIOS;
  readonly hoy = hoyTexto();

  peliculas = signal<IPelicula[]>([]);
  inicios = signal<Date[]>([]); // vista previa de lo que se va a crear
  peliculaElegida = signal<IPelicula | null>(null);
  guardando = signal(false);
  resultados = signal<IResultadoProgramacion[] | null>(null);

  creadas = computed(() => this.resultados()?.filter((r) => r.creada).length ?? 0);

  // Si el admin no tocó el precio VIP, se calcula solo (+50%)
  private vipEditadoAMano = false;
  private suscripciones: Subscription[] = [];

  formulario = new FormGroup(
    {
      pelicula_id: new FormControl<number | null>(null, Validators.required),
      formato: new FormControl<Formato>('2D', { nonNullable: true }),
      idioma: new FormControl<Idioma>('Castellano', { nonNullable: true }),
      precio: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
      precio_vip: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
      desde: new FormControl<string | null>(this.hoy, Validators.required),
      hasta: new FormControl<string | null>(null, Validators.required),
      dias: new FormControl<number[]>([], { nonNullable: true, validators: minimoUno() }),
      horas: new FormControl<string[]>([], { nonNullable: true, validators: minimoUno() }),
    },
    { validators: rangoDeFechas('desde', 'hasta', 62) },
  );

  async ngOnInit() {
    // Solo películas visibles en la cartelera
    const todas = await this.peliculaS.obtenerPeliculas();
    this.peliculas.set(todas.filter((p) => p.activa));

    const c = this.formulario.controls;

    this.suscripciones.push(
      // Cada cambio del formulario recalcula la vista previa
      this.formulario.valueChanges.subscribe(() => this.actualizarVistaPrevia()),

      c.pelicula_id.valueChanges.subscribe((id) => {
        this.peliculaElegida.set(this.peliculas().find((p) => p.id === Number(id)) ?? null);
      }),

      c.precio.valueChanges.subscribe((precio) => {
        if (!this.vipEditadoAMano && precio) {
          c.precio_vip.setValue(Math.round(precio * 1.5), { emitEvent: false });
        }
      }),
    );
  }

  ngOnDestroy() {
    this.suscripciones.forEach((s) => s.unsubscribe());
  }

  marcarVipManual() {
    this.vipEditadoAMano = true;
  }

  private actualizarVistaPrevia() {
    const { desde, hasta, dias, horas } = this.formulario.getRawValue();

    if (!desde || !hasta || this.formulario.hasError('rangoInvertido') || this.formulario.hasError('rangoLargo')) {
      this.inicios.set([]);
      return;
    }

    this.inicios.set(generarInicios(desde, hasta, dias, horas));
  }

  // ---------- Botones de selección (chips) ----------
  elegir<T>(control: FormControl<T>, valor: T) {
    control.setValue(valor);
  }

  alternar<T>(control: FormControl<T[]>, valor: T) {
    const actuales = control.value;
    control.setValue(actuales.includes(valor) ? actuales.filter((v) => v !== valor) : [...actuales, valor]);
    control.markAsTouched();
  }

  todosLosDias() {
    this.formulario.controls.dias.setValue(this.diasSemana.map((d) => d.valor));
  }

  // ---------- Guardar ----------
  async programar() {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.mensajes.error('Revisá los campos marcados.');
      return;
    }

    const inicios = this.inicios();
    if (inicios.length === 0) {
      this.mensajes.error('Con esos días y fechas no se arma ninguna función.');
      return;
    }

    this.guardando.set(true);

    const datos = this.formulario.getRawValue();
    const resultados = await this.funcionS.programar({
      pelicula_id: Number(datos.pelicula_id),
      inicios,
      formato: datos.formato,
      idioma: datos.idioma,
      precio: datos.precio!,
      precio_vip: datos.precio_vip!,
    });

    this.guardando.set(false);

    if (!resultados) {
      this.mensajes.error('No se pudieron programar las funciones.');
      return;
    }

    this.resultados.set(resultados);

    const creadas = this.creadas();
    if (creadas === resultados.length) {
      this.mensajes.exito(`Se programaron las ${creadas} funciones.`);
    } else {
      this.mensajes.info(`Se programaron ${creadas} de ${resultados.length} funciones. Revisá el detalle.`);
    }
  }
}
