import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import { IPropuesta } from '../../../interfaces/Comunidad';
import { Auth } from '../../../services/auth.service';
import { PerfilService } from '../../../services/perfil.service';
import { Mensajes } from '../../../services/mensajes.service';
import { ErrorCampo } from '../../compartidos/error-campo/error-campo';
import { Icono } from '../../compartidos/icono/icono';
import { sinEspaciosVacios } from '../../../validadores/validadores';

/*
  PROPONER UNA PELÍCULA (P8)
  Una propuesta pendiente a la vez: el formulario se oculta mientras haya una
  esperando respuesta. La base también lo controla (índice único parcial).
*/
@Component({
  imports: [ReactiveFormsModule, DatePipe, ErrorCampo, Icono],
  selector: 'app-mi-propuesta',
  templateUrl: './mi-propuesta.html',
  styleUrl: './mi-propuesta.scss',
})
export class MiPropuesta implements OnInit {
  private authS = inject(Auth);
  private perfilS = inject(PerfilService);
  private mensajes = inject(Mensajes);

  cargando = signal(true);
  enviando = signal(false);
  propuestas = signal<IPropuesta[]>([]);

  pendiente = computed(() => this.propuestas().find((p) => p.estado === 'pendiente') ?? null);

  form = new FormGroup({
    titulo: new FormControl('', [Validators.required, Validators.maxLength(120), sinEspaciosVacios()]),
    descripcion: new FormControl('', [Validators.required, Validators.minLength(20), Validators.maxLength(600)]),
    motivo: new FormControl('', [Validators.required, Validators.minLength(10), Validators.maxLength(400)]),
  });

  async ngOnInit() {
    await this.cargar();
  }

  private async cargar() {
    const perfil = await this.authS.cargarPerfil();
    if (perfil) this.propuestas.set(await this.perfilS.obtenerPropuestas(perfil.id));
    this.cargando.set(false);
  }

  async enviar() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const perfil = this.authS.perfil();
    if (!perfil) return;

    this.enviando.set(true);
    const datos = this.form.getRawValue();
    const error = await this.perfilS.proponer({
      usuario_id: perfil.id,
      titulo: datos.titulo!.trim(),
      descripcion: datos.descripcion!.trim(),
      motivo: datos.motivo!.trim(),
    });
    this.enviando.set(false);

    if (error) {
      this.mensajes.error(error);
      return;
    }

    this.form.reset();
    this.mensajes.exito('¡Propuesta enviada! Te avisamos cuando la revisemos.');
    await this.cargar();
  }

  textoEstado(p: IPropuesta) {
    return { pendiente: 'En revisión', aceptada: 'Aceptada', rechazada: 'No esta vez' }[p.estado];
  }
}
