import { computed, Service, signal } from '@angular/core';

// Cuántas peticiones HTTP hay en curso (lo maneja el interceptor).
// Mientras sea mayor a 0, se ve la barra de carga arriba de todo.
@Service()
export class Cargando {
  private pendientes = signal(0);

  activo = computed(() => this.pendientes() > 0);

  empezar() {
    this.pendientes.update((n) => n + 1);
  }

  terminar() {
    this.pendientes.update((n) => Math.max(0, n - 1));
  }
}
