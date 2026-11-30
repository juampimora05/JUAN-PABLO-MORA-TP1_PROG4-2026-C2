import { Service, signal } from '@angular/core';

export type TipoMensaje = 'exito' | 'error' | 'info';

export interface IMensaje {
  id: number;
  texto: string;
  tipo: TipoMensaje;
}

// Reemplaza a alert(): muestra avisos que desaparecen solos.
// El componente <app-mensajes> (en app.html) lee la señal "lista".
@Service()
export class Mensajes {
  lista = signal<IMensaje[]>([]);

  private contador = 0;

  exito(texto: string) {
    this.agregar(texto, 'exito');
  }

  error(texto: string) {
    this.agregar(texto, 'error');
  }

  info(texto: string) {
    this.agregar(texto, 'info');
  }

  quitar(id: number) {
    this.lista.update((mensajes) => mensajes.filter((m) => m.id !== id));
  }

  private agregar(texto: string, tipo: TipoMensaje) {
    const mensaje: IMensaje = { id: ++this.contador, texto, tipo };

    this.lista.update((mensajes) => [...mensajes, mensaje]);

    // A los 4 segundos se borra solo
    setTimeout(() => this.quitar(mensaje.id), 4000);
  }
}
