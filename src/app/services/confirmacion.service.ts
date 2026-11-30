import { Service, signal } from '@angular/core';

export interface IPregunta {
  titulo: string;
  mensaje: string;
  textoAceptar: string;
}

// Reemplaza a confirm(). Uso:
//   const ok = await this.confirmacion.preguntar('¿Eliminar?', 'No se puede deshacer');
//   if (!ok) return;
@Service()
export class Confirmacion {
  // Si tiene valor, el diálogo se muestra
  pregunta = signal<IPregunta | null>(null);

  // Guardamos la función que resuelve la promesa
  private responder: ((respuesta: boolean) => void) | null = null;

  preguntar(titulo: string, mensaje: string, textoAceptar = 'Aceptar'): Promise<boolean> {
    this.pregunta.set({ titulo, mensaje, textoAceptar });

    return new Promise<boolean>((resolve) => {
      this.responder = resolve;
    });
  }

  // La llama el componente del diálogo al tocar un botón
  cerrar(respuesta: boolean) {
    this.responder?.(respuesta);
    this.responder = null;
    this.pregunta.set(null);
  }
}
