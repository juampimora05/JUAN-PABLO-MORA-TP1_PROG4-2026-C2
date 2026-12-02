import { Service, signal } from '@angular/core';

// Estado COMPARTIDO entre la barra de navegación (donde se escribe)
// y la cartelera (que filtra). Un servicio con signals es la forma
// simple de comunicar dos componentes que no son padre e hijo.
@Service()
export class Busqueda {
  texto = signal('');
}
