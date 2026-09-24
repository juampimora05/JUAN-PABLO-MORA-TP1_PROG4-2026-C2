export default interface IUsuario {
  email: string;
  password: string;
  nombre?: string;
  apellido?: string;
  cumpleanos?: string;
  vacaciones?: number;
  tipo_sangre?: string;
  color_ojos?: string;
}