import { Directive, ElementRef, inject, input } from '@angular/core';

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
