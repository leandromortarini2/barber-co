import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import SectionTitle from "./SectionTitle";
import Reveal from "./Reveal";
import {
  ELEGIR_SERVICIO, formatearPrecio, getHorarios, getServicios, getSucursales, reservar,
  type Horario, type Servicio, type ServicioElegido, type Sucursal,
} from "../lib/sigo";

const input =
  "w-full rounded-lg border border-black/10 bg-white px-4 py-3 outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/30";

const dosDigitos = (n: number) => String(n).padStart(2, "0");
const hoy = () => {
  const d = new Date();
  return `${d.getFullYear()}-${dosDigitos(d.getMonth() + 1)}-${dosDigitos(d.getDate())}`;
};

export default function Booking() {
  const [sucursales, setSucursales] = useState<Sucursal[]>([]);
  const [idSucursal, setIdSucursal] = useState(0);
  const [servicios, setServicios] = useState<Servicio[]>([]);
  const [idServicio, setIdServicio] = useState(0);
  const [fecha, setFecha] = useState(hoy);
  const [horarios, setHorarios] = useState<Horario[] | null>(null);
  const [hora, setHora] = useState("");
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [numeroCliente, setNumeroCliente] = useState("");
  const [recarga, setRecarga] = useState(0);
  const [pedido, setPedido] = useState(0);

  useEffect(() => {
    const elegir = (e: Event) => {
      const { idSucursal, idServicio } = (e as CustomEvent<ServicioElegido>).detail;
      setNumeroCliente("");
      setIdSucursal(idSucursal);
      setPedido(idServicio);
    };
    window.addEventListener(ELEGIR_SERVICIO, elegir);
    return () => window.removeEventListener(ELEGIR_SERVICIO, elegir);
  }, []);

  useEffect(() => {
    getSucursales()
      .then((lista) => {
        setSucursales(lista);
        setIdSucursal(lista[0]?.id_sucursal ?? 0);
        if (lista.length === 0) setError("Todavía no hay sucursales disponibles.");
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  useEffect(() => {
    setServicios([]);
    setIdServicio(0);
    if (!idSucursal) return;
    let vigente = true;
    getServicios(idSucursal)
      .then((lista) => {
        if (!vigente) return;
        setServicios(lista);
        setIdServicio(lista[0]?.id_servicio ?? 0);
      })
      .catch((e: Error) => vigente && setError(e.message));
    return () => { vigente = false; };
  }, [idSucursal]);

  // Se aplica recién cuando la lista de esa sucursal ya está cargada.
  useEffect(() => {
    if (!pedido || !servicios.some((s) => s.id_servicio === pedido)) return;
    setIdServicio(pedido);
    setPedido(0);
  }, [pedido, servicios]);

  useEffect(() => {
    setHorarios(null);
    setHora("");
    if (!idSucursal || !fecha) return;
    let vigente = true;
    getHorarios(idSucursal, fecha, idServicio || undefined)
      .then((lista) => {
        if (!vigente) return;
        const d = new Date();
        const ahora = `${dosDigitos(d.getHours())}:${dosDigitos(d.getMinutes())}`;
        setHorarios(lista.filter((h) => h.disponible && (fecha !== hoy() || h.hora_inicio > ahora)));
      })
      .catch((e: Error) => vigente && setError(e.message));
    return () => { vigente = false; };
  }, [idSucursal, idServicio, fecha, recarga]);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (!hora) return setError("Elegí un horario.");
    setError("");
    setEnviando(true);
    try {
      const turno = await reservar({
        id_sucursal: idSucursal,
        id_servicio: idServicio || undefined,
        fecha_hora: `${fecha}T${hora}:00`,
        nombre: nombre.trim(),
        telefono: telefono.trim(),
        email: email.trim() || undefined,
      });
      setNumeroCliente(turno.numero_cliente);
    } catch (err) {
      setError((err as Error).message);
      setRecarga((n) => n + 1);
    } finally {
      setEnviando(false);
    }
  };

  const otroTurno = () => {
    setNumeroCliente("");
    setRecarga((n) => n + 1);
  };

  return (
    <section id="reservar" className="px-5 py-20 md:py-28">
      <div className="mx-auto max-w-2xl">
        <SectionTitle eyebrow="Turnos online" title="Reservá tu turno" />
        <Reveal>
          {numeroCliente ? (
            <div role="status" className="rounded-2xl bg-white p-10 text-center shadow-sm">
              <CheckCircle2 size={56} className="mx-auto text-gold" />
              <h3 className="mt-4 font-serif text-2xl font-bold">¡Recibimos tu reserva!</h3>
              <p className="mt-2 text-black/60">
                Te vamos a confirmar por WhatsApp. Tu número de cliente es <strong>{numeroCliente}</strong>.
              </p>
              <button onClick={otroTurno} className="mt-6 text-sm font-semibold text-gold underline">
                Reservar otro turno
              </button>
            </div>
          ) : (
            <form onSubmit={enviar} className="space-y-4 rounded-2xl bg-white p-7 shadow-sm">
              {sucursales.length > 1 && (
                <label className="block text-sm font-medium">
                  Sucursal
                  <select className={`${input} select-flecha mt-1`} value={idSucursal} onChange={(e) => setIdSucursal(Number(e.target.value))}>
                    {sucursales.map((s) => (
                      <option key={s.id_sucursal} value={s.id_sucursal}>{s.nombre}</option>
                    ))}
                  </select>
                </label>
              )}
              {servicios.length > 0 && (
                <label className="block text-sm font-medium">
                  Servicio
                  <select className={`${input} select-flecha mt-1`} value={idServicio} onChange={(e) => setIdServicio(Number(e.target.value))}>
                    {servicios.map((s) => (
                      <option key={s.id_servicio} value={s.id_servicio}>
                        {s.nombre} · {s.duracion_minutos} min{s.precio ? ` · ${formatearPrecio(s.precio)}` : ""}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label className="block text-sm font-medium">
                Fecha
                <input type="date" required min={hoy()} value={fecha} onChange={(e) => setFecha(e.target.value)} className={`${input} mt-1`} />
              </label>

              <fieldset>
                <legend className="mb-2 text-sm font-medium">Horario</legend>
                {horarios?.length ? (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {horarios.map((h) => (
                      <button
                        key={h.hora_inicio}
                        type="button"
                        aria-pressed={hora === h.hora_inicio}
                        onClick={() => { setHora(h.hora_inicio); setError(""); }}
                        className={`rounded-lg border py-2 text-sm transition ${
                          hora === h.hora_inicio ? "border-gold bg-gold font-semibold text-ink" : "border-black/10 hover:border-gold"
                        }`}
                      >
                        {h.hora_inicio}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-black/60">
                    {horarios ? "No quedan horarios libres ese día." : idSucursal ? "Buscando horarios…" : "Sin horarios para mostrar."}
                  </p>
                )}
              </fieldset>

              <label className="block text-sm font-medium">
                Nombre
                <input required value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="name" className={`${input} mt-1`} />
              </label>
              <label className="block text-sm font-medium">
                Teléfono (WhatsApp)
                <input required type="tel" value={telefono} onChange={(e) => setTelefono(e.target.value)} autoComplete="tel" className={`${input} mt-1`} />
              </label>
              <label className="block text-sm font-medium">
                Email (opcional)
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className={`${input} mt-1`} />
              </label>

              {error && <p role="alert" className="text-sm font-medium text-red-600">{error}</p>}
              <button
                type="submit"
                disabled={enviando || !hora}
                className="w-full rounded-full bg-ink py-4 font-semibold text-white transition hover:bg-gold hover:text-ink disabled:opacity-50"
              >
                {enviando ? "Reservando…" : "Confirmar reserva"}
              </button>
            </form>
          )}
        </Reveal>
      </div>
    </section>
  );
}
