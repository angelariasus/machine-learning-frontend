'use client';

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { TOOLTIP } from '@/components/graficos/estilo';
import { idSvg } from '@/components/graficos/piezas';
import { IlustracionGrupo } from '@/components/icons/viviendas';
import { Conmutador } from '@/components/ui/Conmutador';
import { Info } from '@/components/ui/Info';
import { COLOR_GRUPO } from '@/lib/constants';
import { formatNumero, formatPeriodo, nombrePropio } from '@/lib/format';
import {
  COLOR_CLASE,
  CORTES_PRONOSTICO,
  DIRECCION_TECLA,
  altoParaAncho,
  colorDeValor,
  contarClases,
  crearProyeccion,
  etiquetasClases,
  limites,
  rutaSvg,
  vecinoEnDireccion,
  type GeometriaMapa,
  type Punto,
} from '@/lib/mapa';
import type { Distrito, Pronostico } from '@/types/api';

export type ModoMapa = 'pronostico' | 'grupo';

const NIVEL_GRUPO: Record<number, string> = { 1: 'bajo', 2: 'medio', 3: 'alto' };
const GRUPOS = [1, 2, 3] as const;

/** Margen (px) entre el mapa y el borde del lienzo. */
const MARGEN = 10;
const ANCHO_TOOLTIP = 300;
/** Alto aproximado del recuadro (cinco líneas). */
const ALTO_TOOLTIP = 160;

/** Etiquetas cortas de la leyenda (las largas van para el lector de pantalla). */
const CLASES_CORTAS = [
  `< ${CORTES_PRONOSTICO[0]}`,
  ...CORTES_PRONOSTICO.slice(1).map((c, i) => `${CORTES_PRONOSTICO[i]} a ${c}`),
  `≥ ${CORTES_PRONOSTICO[CORTES_PRONOSTICO.length - 1]}`,
];
const CLASES_LARGAS = etiquetasClases(CORTES_PRONOSTICO, 'kWh');

/** Relleno de un grupo k-means: color del grupo y una textura propia (puntos, rayas o cuadros). */
function PatronGrupo({ id, grupo }: { id: string; grupo: number }) {
  const color = COLOR_GRUPO[grupo];
  const marca = { stroke: 'rgb(var(--surface))', strokeOpacity: 0.75 };
  if (grupo === 1) {
    return (
      <pattern id={id} patternUnits="userSpaceOnUse" width={8} height={8}>
        <rect width={8} height={8} style={{ fill: color }} />
        <circle cx={4} cy={4} r={1.6} style={{ fill: 'rgb(var(--surface))' }} opacity={0.8} />
      </pattern>
    );
  }
  if (grupo === 2) {
    return (
      <pattern
        id={id}
        patternUnits="userSpaceOnUse"
        width={7}
        height={7}
        patternTransform="rotate(45)"
      >
        <rect width={7} height={7} style={{ fill: color }} />
        <line x1={1.5} y1={0} x2={1.5} y2={7} style={marca} strokeWidth={1.6} />
      </pattern>
    );
  }
  return (
    <pattern id={id} patternUnits="userSpaceOnUse" width={9} height={9}>
      <rect width={9} height={9} style={{ fill: color }} />
      <path d="M0 4.5H9M4.5 0V9" style={marca} strokeWidth={1.4} />
    </pattern>
  );
}

interface FilaMapa {
  ubigeo: string;
  nombre: string;
  ubicacion: string;
  grupo: number | null;
  pronostico: number | null;
  ruta: string;
  punto: Punto;
}

interface Activo {
  ubigeo: string;
  x: number;
  y: number;
  origen: 'raton' | 'teclado';
}

/** Lienzo del mapa: distritos, límites, etiquetas, recuadro emergente y teclado. */
function Lienzo({
  geometria,
  datos,
  modo,
  periodo,
  seleccionado,
  onSeleccionar,
  descripcion,
}: {
  geometria: GeometriaMapa;
  datos: Map<
    string,
    { nombre: string; ubicacion: string; grupo: number | null; pronostico: number | null }
  >;
  modo: ModoMapa;
  periodo: string;
  seleccionado: string | null;
  onSeleccionar: (ubigeo: string) => void;
  descripcion: string;
}) {
  const id = idSvg(useId());
  const caja = useRef<HTMLDivElement>(null);
  const porPuntero = useRef(false);
  const [tam, setTam] = useState<{ ancho: number; alto: number } | null>(null);
  const [activo, setActivo] = useState<Activo | null>(null);

  const lim = useMemo(
    () => limites(geometria.departamentos.flatMap((d) => d.anillos)),
    [geometria],
  );

  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    const medir = () => setTam({ ancho: el.clientWidth, alto: el.clientHeight });
    medir();
    if (typeof ResizeObserver === 'undefined') return;
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    return () => observador.disconnect();
  }, []);

  const dibujo = useMemo(() => {
    if (!tam || tam.ancho < 50 || tam.alto < 50) return null;
    const { proyectar } = crearProyeccion(lim, tam.ancho, tam.alto, MARGEN);
    const filas: FilaMapa[] = geometria.distritos.map((g) => {
      const d = datos.get(g.ubigeo);
      return {
        ubigeo: g.ubigeo,
        nombre: d?.nombre ?? nombrePropio(g.distrito),
        ubicacion: d?.ubicacion ?? `${nombrePropio(g.provincia)}, ${nombrePropio(g.departamento)}`,
        grupo: d?.grupo ?? null,
        pronostico: d?.pronostico ?? null,
        ruta: rutaSvg(g.anillos, proyectar),
        punto: proyectar(g.punto[0], g.punto[1]),
      };
    });
    return {
      filas,
      puntos: filas.map((f) => f.punto),
      provincias: geometria.provincias.map((p) => {
        const [x, y] = proyectar(p.punto[0], p.punto[1]);
        return {
          clave: p.clave,
          nombre: nombrePropio(p.provincia),
          ruta: rutaSvg(p.anillos, proyectar),
          x,
          y,
        };
      }),
      departamentos: geometria.departamentos.map((d) => ({
        clave: d.clave,
        ruta: rutaSvg(d.anillos, proyectar),
      })),
      oceano: proyectar(-81.12, -3.62),
    };
  }, [tam, lim, geometria, datos]);

  const filaDe = (u: string | null | undefined) => dibujo?.filas.find((f) => f.ubigeo === u);
  const filaActiva = filaDe(activo?.ubigeo);
  const filaElegida = filaDe(seleccionado);

  const relleno = (f: FilaMapa) =>
    modo === 'pronostico'
      ? colorDeValor(f.pronostico, CORTES_PRONOSTICO)
      : f.grupo
        ? `url(#${id}-g${f.grupo})`
        : 'rgb(var(--surface-sunken))';

  function activarConTeclado(ubigeo: string) {
    const f = filaDe(ubigeo);
    if (f) setActivo({ ubigeo, x: f.punto[0], y: f.punto[1], origen: 'teclado' });
  }

  function teclado(e: KeyboardEvent<HTMLDivElement>) {
    if (!dibujo) return;
    const direccion = DIRECCION_TECLA[e.key];
    if (direccion) {
      e.preventDefault();
      const base = activo?.ubigeo ?? seleccionado ?? dibujo.filas[0].ubigeo;
      const i = Math.max(
        0,
        dibujo.filas.findIndex((f) => f.ubigeo === base),
      );
      activarConTeclado(dibujo.filas[vecinoEnDireccion(dibujo.puntos, i, direccion)].ubigeo);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (activo) onSeleccionar(activo.ubigeo);
    } else if (e.key === 'Escape') {
      if (activo) {
        e.preventDefault();
        setActivo(null);
      }
    } else if (e.key === 'Home' && seleccionado) {
      e.preventDefault();
      activarConTeclado(seleccionado);
    }
  }

  function moverPuntero(e: PointerEvent<SVGPathElement>, ubigeo: string) {
    const r = caja.current?.getBoundingClientRect();
    if (!r) return;
    setActivo({ ubigeo, x: e.clientX - r.left, y: e.clientY - r.top, origen: 'raton' });
  }

  const textoValor = (f: FilaMapa) =>
    f.pronostico === null ? 'sin dato' : `${formatNumero(f.pronostico, 1)} kWh`;
  const textoGrupo = (f: FilaMapa) =>
    f.grupo ? `grupo ${f.grupo}, consumo ${NIVEL_GRUPO[f.grupo]}` : 'sin grupo';
  const anuncio =
    filaActiva && activo?.origen === 'teclado'
      ? `${filaActiva.nombre}, ${filaActiva.ubicacion}. Pronóstico: ${textoValor(filaActiva)}; ${textoGrupo(filaActiva)}.${
          filaActiva.ubigeo === seleccionado
            ? ' Es el distrito elegido.'
            : ' Pulse Enter para ver su detalle.'
        }`
      : '';

  // Recuadro emergente: con el ratón, a la derecha del puntero (o a la izquierda si no cabe);
  // con el teclado, encima o debajo del distrito, para no tapar su contorno.
  let posicion: { left: number; top: number } | null = null;
  if (activo && tam) {
    const limitar = (v: number, max: number) => Math.min(Math.max(4, v), Math.max(4, max));
    if (activo.origen === 'raton') {
      const derecha = activo.x + 18 + ANCHO_TOOLTIP <= tam.ancho;
      posicion = {
        left: derecha ? activo.x + 18 : Math.max(4, activo.x - 18 - ANCHO_TOOLTIP),
        top: limitar(activo.y - 50, tam.alto - ALTO_TOOLTIP),
      };
    } else {
      const abajo = activo.y < tam.alto / 2;
      posicion = {
        left: limitar(activo.x - ANCHO_TOOLTIP / 2, tam.ancho - ANCHO_TOOLTIP - 4),
        top: limitar(abajo ? activo.y + 34 : activo.y - 34 - ALTO_TOOLTIP, tam.alto - ALTO_TOOLTIP),
      };
    }
  }

  return (
    // El mapa es una sola parada de Tab; las flechas recorren los distritos vecinos.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div
      ref={caja}
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      role="application"
      aria-roledescription="mapa"
      aria-label={`Mapa de distritos coloreado según ${
        modo === 'pronostico'
          ? `el pronóstico de ${formatPeriodo(periodo, true)}`
          : 'el grupo k-means'
      }`}
      aria-describedby={`${id}-desc`}
      onKeyDown={teclado}
      onPointerDown={() => {
        porPuntero.current = true;
      }}
      onFocus={() => {
        if (!porPuntero.current && seleccionado) activarConTeclado(seleccionado);
        porPuntero.current = false;
      }}
      onBlur={() => setActivo(null)}
      className="relative w-full rounded-md"
      style={{
        aspectRatio: `${1000} / ${altoParaAncho(lim, 1000, MARGEN)}`,
        maxHeight: 'calc(100dvh - 280px)',
        minHeight: 420,
      }}
    >
      <p id={`${id}-desc`} className="sr-only">
        {descripcion} Use las flechas para pasar a los distritos vecinos; Enter abre el detalle del
        distrito; Inicio vuelve al distrito elegido; Escape oculta el recuadro. La lista de
        distritos está en la vista «Lista».
      </p>
      <p className="sr-only" aria-live="polite">
        {anuncio}
      </p>
      {dibujo && tam ? (
        <svg
          width={tam.ancho}
          height={tam.alto}
          viewBox={`0 0 ${tam.ancho} ${tam.alto}`}
          aria-hidden="true"
          className="absolute inset-0 block"
          onPointerLeave={() => setActivo((a) => (a?.origen === 'raton' ? null : a))}
        >
          <defs>
            <filter id={`${id}-sombra`} x="-40%" y="-40%" width="180%" height="180%">
              <feDropShadow
                dx="0"
                dy="2"
                stdDeviation="3.5"
                floodColor="#000"
                floodOpacity="0.35"
              />
            </filter>
            {GRUPOS.map((g) => (
              <PatronGrupo key={g} id={`${id}-g${g}`} grupo={g} />
            ))}
          </defs>
          <text
            x={dibujo.oceano[0]}
            y={dibujo.oceano[1]}
            textAnchor="middle"
            className="text-[14px] italic"
            style={{ fill: 'rgb(var(--ink-muted))' }}
          >
            <tspan x={dibujo.oceano[0]}>Océano</tspan>
            <tspan x={dibujo.oceano[0]} dy={18}>
              Pacífico
            </tspan>
          </text>
          <g>
            {dibujo.filas.map((f) => (
              // eslint-disable-next-line jsx-a11y/click-events-have-key-events -- el teclado va por el contenedor (flechas y Enter)
              <path
                key={f.ubigeo}
                data-ubigeo={f.ubigeo}
                d={f.ruta}
                fillRule="evenodd"
                className="cursor-pointer motion-safe:transition-[fill] motion-safe:duration-200"
                style={{
                  fill: relleno(f),
                  stroke: 'rgb(var(--surface))',
                  strokeWidth: 0.9,
                  strokeLinejoin: 'round',
                }}
                onPointerMove={(e) => moverPuntero(e, f.ubigeo)}
                onClick={() => onSeleccionar(f.ubigeo)}
              />
            ))}
          </g>
          {/* Límites de provincia y de departamento: línea con un halo del color de la superficie
              para que contraste sobre cualquier relleno. */}
          <g style={{ fill: 'none', strokeLinejoin: 'round', pointerEvents: 'none' }}>
            {dibujo.provincias.map((p) => (
              <path
                key={`c${p.clave}`}
                d={p.ruta}
                style={{ stroke: 'rgb(var(--surface))', strokeWidth: 4.5 }}
              />
            ))}
            {dibujo.departamentos.map((d) => (
              <path
                key={`c${d.clave}`}
                d={d.ruta}
                style={{ stroke: 'rgb(var(--surface))', strokeWidth: 7 }}
              />
            ))}
            {dibujo.provincias.map((p) => (
              <path
                key={p.clave}
                d={p.ruta}
                style={{ stroke: 'rgb(var(--ink-muted))', strokeWidth: 1.8 }}
              />
            ))}
            {dibujo.departamentos.map((d) => (
              <path
                key={d.clave}
                d={d.ruta}
                style={{ stroke: 'rgb(var(--ink))', strokeWidth: 3 }}
              />
            ))}
          </g>
          <g style={{ fill: 'none', pointerEvents: 'none', strokeLinejoin: 'round' }}>
            {filaActiva && filaActiva.ubigeo !== seleccionado ? (
              <path d={filaActiva.ruta} style={{ stroke: 'rgb(var(--ink))', strokeWidth: 2.5 }} />
            ) : null}
            {filaElegida ? (
              <>
                {/* Distrito elegido: se redibuja encima con su color, un halo claro, un borde oscuro
                    grueso y una sombra. */}
                <path
                  d={filaElegida.ruta}
                  fillRule="evenodd"
                  style={{ fill: 'none', stroke: 'rgb(var(--surface))', strokeWidth: 10 }}
                />
                <path
                  d={filaElegida.ruta}
                  fillRule="evenodd"
                  data-elegido={filaElegida.ubigeo}
                  filter={`url(#${id}-sombra)`}
                  style={{
                    fill: relleno(filaElegida),
                    stroke: 'rgb(var(--ink))',
                    strokeWidth: 4.5,
                  }}
                />
                {/* Marca con un pulso suave: se ve aunque el distrito sea pequeño. */}
                <circle
                  cx={filaElegida.punto[0]}
                  cy={filaElegida.punto[1]}
                  r={8}
                  className="motion-reduce:hidden motion-safe:animate-[mapa-pulso_1.8s_ease-out_infinite]"
                  style={{
                    fill: 'rgb(var(--ink))',
                    transformBox: 'fill-box',
                    transformOrigin: 'center',
                  }}
                />
                <circle
                  cx={filaElegida.punto[0]}
                  cy={filaElegida.punto[1]}
                  r={8}
                  style={{
                    fill: 'rgb(var(--ink))',
                    stroke: 'rgb(var(--surface))',
                    strokeWidth: 3,
                  }}
                />
              </>
            ) : null}
          </g>
          <g style={{ pointerEvents: 'none' }} className="text-[14px] font-semibold">
            {dibujo.provincias.map((p) => {
              const partes = p.nombre.length > 12 ? p.nombre.split(' ') : [p.nombre];
              return (
                <text
                  key={p.clave}
                  x={p.x}
                  y={p.y - ((partes.length - 1) * 17) / 2}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  paintOrder="stroke"
                  style={{
                    fill: 'rgb(var(--ink))',
                    stroke: 'rgb(var(--surface))',
                    strokeWidth: 4,
                    strokeLinejoin: 'round',
                  }}
                >
                  {partes.map((t, i) => (
                    <tspan key={t} x={p.x} dy={i === 0 ? 0 : 17}>
                      {t}
                    </tspan>
                  ))}
                </text>
              );
            })}
          </g>
        </svg>
      ) : null}
      {filaActiva && posicion ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-10 space-y-1"
          style={{ ...TOOLTIP, ...posicion, width: ANCHO_TOOLTIP, minWidth: 0 }}
        >
          <p className="text-base font-semibold leading-6">{filaActiva.nombre}</p>
          <p className="text-ink-muted">{filaActiva.ubicacion}</p>
          <p className="flex items-center gap-2 pt-1">
            <span
              className="inline-block h-4 w-6 shrink-0 rounded-[3px] border border-border-strong"
              style={{ background: colorDeValor(filaActiva.pronostico, CORTES_PRONOSTICO) }}
            />
            <span className="whitespace-nowrap">Pronóstico {formatPeriodo(periodo)}</span>
            <span className="num ml-auto whitespace-nowrap font-semibold">
              {textoValor(filaActiva)}
            </span>
          </p>
          {filaActiva.grupo ? (
            <p className="flex items-center gap-2">
              <IlustracionGrupo grupo={filaActiva.grupo} size={26} className="-my-1 shrink-0" />
              <span>Grupo {filaActiva.grupo}</span>
              <span className="ml-auto whitespace-nowrap font-semibold">
                Consumo {NIVEL_GRUPO[filaActiva.grupo]}
              </span>
            </p>
          ) : null}
          <p className="pt-0.5 text-ink-muted">
            {filaActiva.ubigeo === seleccionado
              ? 'Distrito elegido'
              : activo?.origen === 'teclado'
                ? 'Enter: ver el detalle'
                : 'Clic: ver el detalle'}
          </p>
        </div>
      ) : null}
    </div>
  );
}

/** Leyenda del pronóstico: cinco clases en una barra escalonada, con su rango y cuántos distritos. */
function LeyendaClases({ cuentas }: { cuentas: number[] }) {
  return (
    <ul className="grid min-h-[68px] grid-cols-5 gap-1" aria-label="Leyenda: kWh por hogar">
      {CLASES_CORTAS.map((corta, i) => (
        <li key={corta} className="min-w-0">
          <span
            aria-hidden="true"
            className="block h-5 rounded-[3px] border border-border-strong"
            style={{ background: COLOR_CLASE[i] }}
          />
          <span aria-hidden="true" className="num mt-1 block text-[15px] font-medium text-ink">
            {corta}
          </span>
          <span aria-hidden="true" className="block text-sm text-ink-muted">
            {cuentas[i]} {cuentas[i] === 1 ? 'distrito' : 'distritos'}
          </span>
          <span className="sr-only">
            {CLASES_LARGAS[i]}: {cuentas[i]} distritos
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Leyenda de los grupos: vivienda, textura y nivel de consumo. */
function LeyendaGrupos({ cuentas }: { cuentas: Record<number, number> }) {
  const id = idSvg(useId());
  return (
    <ul className="grid min-h-[68px] grid-cols-3 gap-2" aria-label="Leyenda: grupos k-means">
      {GRUPOS.map((g) => (
        <li key={g} className="flex items-center gap-2">
          <IlustracionGrupo grupo={g} size={40} className="shrink-0" />
          <span className="min-w-0">
            <span className="flex items-center gap-1.5 text-[15px] font-medium leading-6 text-ink">
              <svg aria-hidden="true" width={24} height={18} className="shrink-0">
                <defs>
                  <PatronGrupo id={`${id}-g${g}`} grupo={g} />
                </defs>
                <rect
                  x={0.75}
                  y={0.75}
                  width={22.5}
                  height={16.5}
                  rx={3}
                  style={{ fill: `url(#${id}-g${g})`, stroke: 'rgb(var(--border-strong))' }}
                />
              </svg>
              {NIVEL_GRUPO[g].charAt(0).toUpperCase() + NIVEL_GRUPO[g].slice(1)}
              <span className="sr-only">
                {' '}
                (grupo {g}): {cuentas[g] ?? 0} distritos
              </span>
            </span>
            <span aria-hidden="true" className="block text-sm text-ink-muted">
              {cuentas[g] ?? 0} distritos
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Mapa de los 78 distritos de Piura y Tumbes, coloreado según el pronóstico del mes siguiente o el
 * grupo k-means. Elegir un distrito en el mapa equivale a elegirlo en la lista.
 */
export function MapaDistritos({
  geometria,
  distritos,
  pronosticos,
  seleccionado,
  onSeleccionar,
}: {
  geometria: GeometriaMapa;
  distritos: Distrito[];
  pronosticos: Pronostico[];
  seleccionado: string | null;
  onSeleccionar: (ubigeo: string) => void;
}) {
  const [modo, setModo] = useState<ModoMapa>('pronostico');
  const periodo = pronosticos[0]?.periodo ?? '';

  const datos = useMemo(() => {
    const pron = new Map(pronosticos.map((p) => [p.ubigeo, p.consumo]));
    return new Map(
      distritos.map((d) => [
        d.ubigeo,
        {
          nombre: nombrePropio(d.distrito),
          ubicacion: `${nombrePropio(d.provincia)}, ${nombrePropio(d.departamento)}`,
          grupo: d.grupo,
          pronostico: pron.get(d.ubigeo) ?? null,
        },
      ]),
    );
  }, [distritos, pronosticos]);

  const resumen = useMemo(() => {
    const valores = pronosticos.map((p) => p.consumo);
    const cuentasClases = contarClases(valores, CORTES_PRONOSTICO);
    const cuentasGrupos: Record<number, number> = {};
    for (const d of distritos) cuentasGrupos[d.grupo] = (cuentasGrupos[d.grupo] ?? 0) + 1;
    const orden = [...pronosticos].sort((a, b) => b.consumo - a.consumo);
    const nombre = (p: Pronostico | undefined) =>
      p ? `${nombrePropio(p.distrito)} (${formatNumero(p.consumo, 1)} kWh)` : '-';
    const total = geometria.distritos.length;
    const texto =
      modo === 'pronostico'
        ? `Mapa de ${total} distritos de Piura y Tumbes coloreado según el pronóstico del consumo medio por hogar para ${formatPeriodo(periodo, true)}. ` +
          `Mayor pronóstico: ${nombre(orden[0])}; menor: ${nombre(orden[orden.length - 1])}. ` +
          CLASES_LARGAS.map((c, i) => `${c}: ${cuentasClases[i]} distritos`).join('; ') +
          '.'
        : `Mapa de ${total} distritos de Piura y Tumbes coloreado según el grupo de consumo k-means. ` +
          GRUPOS.map(
            (g) => `Grupo ${g}, consumo ${NIVEL_GRUPO[g]}: ${cuentasGrupos[g] ?? 0} distritos`,
          ).join('; ') +
          '.';
    return { cuentasClases, cuentasGrupos, texto };
  }, [pronosticos, distritos, geometria, modo, periodo]);

  return (
    <div className="space-y-3">
      <Conmutador
        etiqueta="Colorear el mapa según"
        valor={modo}
        onChange={setModo}
        opciones={[
          {
            valor: 'pronostico',
            texto: `Pronóstico de ${formatPeriodo(periodo).toLowerCase()} (kWh)`,
            titulo: `Pronóstico del consumo medio por hogar para ${formatPeriodo(periodo, true)}`,
          },
          { valor: 'grupo', texto: 'Grupo (k-means)', titulo: 'Grupo de consumo según k-means' },
        ]}
      />
      {modo === 'pronostico' ? (
        <LeyendaClases cuentas={resumen.cuentasClases} />
      ) : (
        <LeyendaGrupos cuentas={resumen.cuentasGrupos} />
      )}
      <Lienzo
        geometria={geometria}
        datos={datos}
        modo={modo}
        periodo={periodo}
        seleccionado={seleccionado}
        onSeleccionar={onSeleccionar}
        descripcion={resumen.texto}
      />
      <p className="flex items-center gap-1 text-sm text-ink-muted">
        {modo === 'pronostico'
          ? 'kWh por hogar · clic para ver el distrito'
          : 'Grupos k-means · clic para ver el distrito'}
        <Info etiqueta="Más información: el mapa">
          <ul>
            <li>
              {modo === 'pronostico'
                ? `Color: consumo medio por hogar pronosticado para ${formatPeriodo(periodo, true)} (kWh por suministro activo). 140 kWh es el tope del descuento del FOSE.`
                : 'Color y textura: grupo de consumo de k-means (k = 3), de bajo a alto.'}
            </li>
            <li>
              Borde grueso con sombra: distrito elegido. Líneas gruesas: provincias; más gruesas:
              departamentos.
            </li>
            <li>Límites distritales referenciales del INEI (2025).</li>
          </ul>
        </Info>
      </p>
    </div>
  );
}
