import { Component, input, signal } from '@angular/core';
import { AbstractControl } from '@angular/forms';
import { Subscription } from 'rxjs';

// Muestra el mensaje de error de un campo del formulario.
// Uso: <app-error-campo [control]="formulario.controls.email" />
@Component({
  imports: [],
  selector: 'app-error-campo',
  styleUrl: './error-campo.css',
  templateUrl: './error-campo.html',
})
export class ErrorCampo {
  control = input.required<AbstractControl>();

  // Guardamos el mensaje en una señal para que la pantalla se actualice
  mensaje = signal<string | null>(null);

  private suscripcion?: Subscription;

  ngOnInit() {
    // "events" avisa cada vez que el campo cambia de valor,
    // de validez o pasa a "tocado" (por ejemplo con markAllAsTouched)
    this.suscripcion = this.control().events.subscribe(() => {
      this.mensaje.set(this.calcularMensaje());
    });
  }

  ngOnDestroy() {
    this.suscripcion?.unsubscribe();
  }

  // Devuelve el texto del primer error que encuentre
  private calcularMensaje(): string | null {
    const c = this.control();

    // Solo mostramos errores si el usuario ya tocó el campo
    if (!c.errors || !c.touched) return null;

    const e = c.errors;
    if (e['fechaIncompleta']) return 'Completá la fecha (DD/MM/AAAA).';
    if (e['fechaInvalida']) return 'Esa fecha no existe.';
    if (e['required']) return 'Este campo es obligatorio.';
    if (e['email']) return 'El email no es válido.';
    if (e['minlength']) return `Mínimo ${e['minlength'].requiredLength} caracteres.`;
    if (e['maxlength']) return `Máximo ${e['maxlength'].requiredLength} caracteres.`;
    if (e['min']) return `El valor mínimo es ${e['min'].min}.`;
    if (e['max']) return `El valor máximo es ${e['max'].max}.`;
    if (e['fechaFutura']) return 'La fecha no puede ser futura.';
    if (e['edadMinima']) return `Tenés que tener al menos ${e['edadMinima']} años.`;
    if (e['edadMaxima']) return 'Revisá la fecha, la edad no es válida.';
    if (e['minimoUno']) return 'Elegí al menos una opción.';
    if (e['noEsFutura']) return 'Tiene que ser una fecha posterior a hoy.';
    if (e['digitosExactos']) return `Tiene que tener ${e['digitosExactos']} dígitos.`;
    if (e['vencimiento']) return 'Usá el formato MM/AA.';
    if (e['vencida']) return 'La tarjeta está vencida.';
    if (e['soloLetras']) return 'Solo se permiten letras.';
    if (e['soloEspacios']) return 'Escribí algo más que espacios.';
    return 'Valor inválido.';
  }
}
