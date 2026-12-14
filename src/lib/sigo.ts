// Cliente de la API pública de SIGO (turnos). La configuración va en .env (ver .env.example).
const API = import.meta.env.VITE_SIGO_API_URL;
const NEGOCIO = Number(import.meta.env.VITE_SIGO_NEGOCIO_ID);

export interface Sucursal { id_sucursal: number; nombre: string; direccion: string | null }
export interface Servicio {
  id_servicio: number;
  nombre: string;
  duracion_minutos: number;
  precio: number | null;
  descripcion: string | null;
  imagen_url: string | null;
}
export interface Horario { hora_inicio: string; hora_fin: string; disponible: boolean }
export interface Reserva {
  id_sucursal: number;
  id_servicio?: number;
  fecha_hora: string;
  nombre: string;
  telefono: string;
  email?: string;
}

async function pedir<T>(ruta: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${ruta}`, init);
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ?? "No pudimos conectarnos. Probá de nuevo.");
  return data as T;
}

// Sin un negocio configurado no se consulta: la API devolvería sucursales de todos los negocios.
export const getSucursales = async () => {
  if (!API || !Number.isInteger(NEGOCIO) || NEGOCIO <= 0) throw new Error("Reservas online no configuradas.");
  return pedir<Sucursal[]>(`/public/sucursales?id_negocio=${NEGOCIO}`);
};

export const getServicios = (idSucursal: number) =>
  pedir<Servicio[]>(`/public/servicios?id_sucursal=${idSucursal}`);

export const getHorarios = (idSucursal: number, fecha: string, idServicio?: number) =>
  pedir<Horario[]>(
    `/public/turnos/disponibilidad?id_sucursal=${idSucursal}&fecha=${fecha}` +
      (idServicio ? `&id_servicio=${idServicio}` : ""),
  );

export const reservar = (reserva: Reserva) =>
  pedir<{ numero_cliente: string }>("/public/turnos", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(reserva),
  });

/** Avisa a la reserva qué servicio se tocó en la lista. */
export const ELEGIR_SERVICIO = "elegir-servicio";
export interface ServicioElegido { idSucursal: number; idServicio: number }

export const formatearPrecio = (precio: number) =>
  new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(precio);
