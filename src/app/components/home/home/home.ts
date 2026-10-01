import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import IPelicula from '../../../interfaces/Pelicula';
import { Auth } from '../../../services/auth.service';

@Component({
  imports: [CommonModule],
  selector: 'app-home',
  styleUrl: './home.scss',
  templateUrl: './home.html',
})
export class Home {


  authS = inject(Auth);

  peliculas: IPelicula[] = [
    //{ id: 1, titulo: 'El Despertar Cuántico', imagen: 'https://via.placeholder.com/300x450/111/fff?text=Poster+1', generos: ['Ciencia Ficción', 'Acción'], duracion: 120, esTopVentas: true },
    //{ id: 2, titulo: 'Risas en la Oficina', imagen: 'https://via.placeholder.com/300x450/222/fff?text=Poster+2', generos: ['Comedia'], duracion: 95, esTopVentas: true },
    //{ id: 3, titulo: 'Sombras del Pasado', imagen: 'https://via.placeholder.com/300x450/333/fff?text=Poster+3', generos: ['Suspenso', 'Drama'], duracion: 110, esTopVentas: true },
    //{ id: 4, titulo: 'Aventura en la Jungla', imagen: 'https://via.placeholder.com/300x450/444/fff?text=Poster+4', generos: ['Aventura', 'Comedia', 'Familiar'], duracion: 105 },
    //{ id: 5, titulo: 'Amor en París', imagen: 'https://via.placeholder.com/300x450/555/fff?text=Poster+5', generos: ['Romance', 'Drama'], duracion: 130 },
  ];

  // Función que se ejecutará al escribir en el buscador
  buscarPorGenero(event: any) {
    const busqueda = event.target.value;
    console.log('Filtrando películas por el género:', busqueda);
    // A futuro acá implementaremos la lógica de filtrado real
  }

  cerrarSesion() {
    this.authS.cerrarSesion();
  }


  
}
