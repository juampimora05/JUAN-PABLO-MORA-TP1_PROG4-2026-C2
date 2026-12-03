import { Service, signal } from '@angular/core';

@Service()
export class Busqueda {
  texto = signal('');
}
