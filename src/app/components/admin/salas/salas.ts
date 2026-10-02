import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import ISala from '../../../interfaces/Sala'; // Ajustá la ruta según tu proyecto

@Component({
  selector: 'app-salas-admin',
  imports: [FormsModule], // Necesario para [(ngModel)]
  templateUrl: './salas.html',
  styleUrls: ['./salas.scss']
})
export class Salas {
  
  vistaActual: 'lista' | 'formulario' = 'lista';
  modoFormulario: 'agregar' | 'editar' = 'agregar';

  // Datos simulados iniciales basados en tu imagen de referencia
  salas: ISala[] = [
    { id: 1, nombre: 'Sala 1', filas: 8, columnas: 10, activa: true },
    { id: 2, nombre: 'Sala 2', filas: 10, columnas: 12, activa: true },
    { id: 3, nombre: 'Sala VIP', filas: 6, columnas: 8, activa: false }
  ];

  // Objeto temporal para el formulario
  salaActual: ISala = this.getSalaVacia();

  // Retorna una sala en blanco para el alta
  getSalaVacia(): ISala {
    return { nombre: '', filas: 0, columnas: 0, activa: true };
  }

  // MAGIA DEL CÁLCULO: Se actualiza solo cada vez que filas o columnas cambian
  get capacidadEstimada(): number {
    const filas = this.salaActual.filas || 0;
    const columnas = this.salaActual.columnas || 0;
    return filas * columnas;
  }

  abrirAgregar() {
    this.salaActual = this.getSalaVacia();
    this.modoFormulario = 'agregar';
    this.vistaActual = 'formulario';
  }

  abrirEditar(sala: ISala) {
    this.salaActual = { ...sala }; // Clonamos el objeto para no editar la fila en tiempo real antes de guardar
    this.modoFormulario = 'editar';
    this.vistaActual = 'formulario';
  }

  volverALista() {
    this.vistaActual = 'lista';
  }

  toggleEstado(sala: ISala) {
    sala.activa = !sala.activa;
  }

  guardarSala(event: Event) {
    event.preventDefault();
    
    if (this.modoFormulario === 'agregar') {
      // Simulamos la creación de un ID
      this.salaActual.id = this.salas.length > 0 ? Math.max(...this.salas.map(s => s.id || 0)) + 1 : 1;
      this.salas.push(this.salaActual);
    } else {
      // Actualizamos la sala existente
      const index = this.salas.findIndex(s => s.id === this.salaActual.id);
      if (index !== -1) {
        this.salas[index] = this.salaActual;
      }
    }
    
    this.volverALista();
  }
}