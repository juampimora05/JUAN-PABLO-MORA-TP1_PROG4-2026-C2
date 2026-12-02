import { Directive, ElementRef, inject, input } from '@angular/core';

/*
  DIRECTIVA PROPIA (clase 08)
  Si la imagen no carga (URL rota, sin internet, póster borrado),
  la reemplaza por una imagen de respaldo.

  Uso: <img [src]="peli.imagen" appImagenRespaldo>
*/
@Directive({
  selector: 'img[appImagenRespaldo]',
  host: {
    '(error)': 'alFallar()',
  },
})
export class ImagenRespaldo {
  private el: ElementRef<HTMLImageElement> = inject(ElementRef);

  respaldo = input('poster-vacio.svg', { alias: 'appImagenRespaldo' });

  alFallar() {
    const img = this.el.nativeElement;
    const respaldo = this.respaldo() || 'poster-vacio.svg';

    // Evita un bucle infinito si el respaldo también fallara
    if (!img.src.endsWith(respaldo)) {
      img.src = respaldo;
    }
  }
}
