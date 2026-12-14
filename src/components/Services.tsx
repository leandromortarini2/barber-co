import { useEffect, useState } from "react";
import { Scissors, Sparkles, Layers, Crown } from "lucide-react";
import SectionTitle from "./SectionTitle";
import Reveal from "./Reveal";
import { ELEGIR_SERVICIO, formatearPrecio, getServicios, getSucursales, type ServicioElegido } from "../lib/sigo";

const ICONOS = [Scissors, Sparkles, Layers, Crown];

interface Tarjeta {
  icon: typeof Scissors;
  name: string;
  desc: string | null;
  price: string | null;
  img?: string | null;
  elegido?: ServicioElegido;
}

// Respaldo por si SIGO no responde o todavía no hay servicios cargados.
const RESPALDO: Tarjeta[] = [
  { icon: Scissors, name: "Corte clásico", desc: "Tijera y máquina, terminado con navaja y toalla caliente.", price: "$12.000" },
  { icon: Sparkles, name: "Barba", desc: "Perfilado, recorte y tratamiento con aceites esenciales.", price: "$8.000" },
  { icon: Layers, name: "Degradé", desc: "Fade a medida: bajo, medio o alto, con acabado impecable.", price: "$14.000" },
  { icon: Crown, name: "Combo completo", desc: "Corte + barba + lavado y peinado. La experiencia total.", price: "$19.000" },
];

export default function Services() {
  const [services, setServices] = useState<Tarjeta[]>(RESPALDO);

  // Los mismos servicios que ofrece la reserva: los de la primera sucursal.
  useEffect(() => {
    getSucursales()
      .then(async (sucursales) => {
        const idSucursal = sucursales[0]?.id_sucursal ?? 0;
        return { idSucursal, lista: idSucursal ? await getServicios(idSucursal) : [] };
      })
      .then(({ idSucursal, lista }) => {
        if (lista.length === 0) return;
        setServices(
          lista.map((s, i) => ({
            icon: ICONOS[i % ICONOS.length],
            name: s.nombre,
            desc: s.descripcion,
            price: s.precio ? formatearPrecio(s.precio) : null,
            img: s.imagen_url,
            elegido: { idSucursal, idServicio: s.id_servicio },
          })),
        );
      })
      .catch(() => {});
  }, []);

  return (
    <section id="servicios" className="px-5 py-20 md:py-28">
      <div className="mx-auto max-w-6xl">
        <SectionTitle eyebrow="Lo que hacemos" title="Nuestros servicios" />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((s, i) => (
            <Reveal key={s.name} delay={i * 0.1}>
              <a
                href="#reservar"
                onClick={() => {
                  if (s.elegido) window.dispatchEvent(new CustomEvent(ELEGIR_SERVICIO, { detail: s.elegido }));
                }}
                aria-label={`Reservar turno: ${s.name}`}
                className="group block h-full rounded-2xl border border-black/5 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:border-gold hover:shadow-xl">
                {s.img ? (
                  <img src={s.img} alt={s.name} loading="lazy" className="aspect-[4/3] w-full rounded-xl object-cover" />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-ink text-gold transition group-hover:bg-gold group-hover:text-ink">
                    <s.icon size={26} />
                  </div>
                )}
                <h3 className="mt-5 font-serif text-xl font-bold">{s.name}</h3>
                {s.desc && <p className="mt-2 text-sm leading-relaxed text-black/60">{s.desc}</p>}
                {s.price && <p className="mt-5 text-2xl font-semibold text-gold">{s.price}</p>}
              </a>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
