'use client';

import Link from 'next/link';
import { Cargando } from '@/components/Cargando';
import { Dispersion } from '@/components/graficos/Dispersion';
import { Lineas } from '@/components/graficos/Lineas';
import { UnPanel } from '@/components/layout/Paneles';
import { Card } from '@/components/ui/Card';
import { Encabezado } from '@/components/ui/Dato';
import { useDistritos, useGrupos } from '@/hooks/useDatos';
import { COLOR_GRUPO, MESES_CORTOS, MESES_LARGOS, NOMBRE_GRUPO } from '@/lib/constants';
import { escalaRedonda } from '@/lib/graficos';
import {
  formatConMenos,
  formatEntero,
  formatKwh,
  formatNumero,
  formatPct,
  nombrePropio,
} from '@/lib/format';
import type { Distrito, Grupo, Grupos, ProyeccionPCA } from '@/types/api';

function Seleccion({ g }: { g: Grupos }) {
  const ks = Object.keys(g.silueta)
    .map(Number)
    .sort((a, b) => a - b);
  const filas = ks.map((k) => ({ k, sse: g.codo[k], silueta: g.silueta[k] }));
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card titulo="Método del codo" aparecer>
        <Lineas
          datos={filas}
          x="k"
          formatoX={(v) => `k = ${v}`}
          decimales={0}
          series={[{ clave: 'sse', nombre: 'SSE (inercia)', color: 'rgb(var(--curva-1))' }]}
          leyenda={false}
          alto={220}
        />
        <p className="mt-2 text-xs text-ink-faint">
          Suma de cuadrados dentro de los grupos: disminuye con fuerza hasta k = 3 y después lo hace
          de forma gradual.
        </p>
      </Card>
      <Card titulo="Coeficiente de silueta" aparecer retraso={0.05}>
        <Lineas
          datos={filas}
          x="k"
          formatoX={(v) => `k = ${v}`}
          decimales={3}
          series={[{ clave: 'silueta', nombre: 'Silueta media', color: 'rgb(var(--curva-1))' }]}
          destacado={{
            x: g.k,
            y: g.silueta[g.k],
            texto: `k = ${g.k}: ${formatNumero(g.silueta[g.k], 3)}`,
          }}
          leyenda={false}
          alto={220}
        />
        <p className="mt-2 text-xs text-ink-faint">
          Se elige el k con la mayor silueta media, entre k = {ks[0]} y k = {ks[ks.length - 1]}.
        </p>
      </Card>
    </div>
  );
}

function Perfiles({ grupos }: { grupos: Grupo[] }) {
  const filas = MESES_CORTOS.map((mes, i) => {
    const fila: Record<string, string | number> = { mes };
    for (const g of grupos) fila[`g${g.grupo}`] = g.perfil[i];
    return fila;
  });
  return (
    <Card titulo="Perfil mensual de cada grupo (2024-2025)" aparecer retraso={0.1}>
      <Lineas
        datos={filas}
        x="mes"
        unidad="kWh"
        escalaLog
        ticksY={[20, 30, 50, 80, 120, 160]}
        series={grupos.map((g) => ({
          clave: `g${g.grupo}`,
          nombre: `Grupo ${g.grupo} (${g.n_distritos} distritos)`,
          color: COLOR_GRUPO[g.grupo],
        }))}
        alto={280}
      />
      <p className="mt-2 text-xs text-ink-faint">
        Consumo medio por suministro activo de los distritos de cada grupo, en escala logarítmica.
        k-means usa el logaritmo de los 12 promedios mensuales de cada distrito, estandarizado mes a
        mes.
      </p>
    </Card>
  );
}

function PlanoPCA({ pca }: { pca: ProyeccionPCA }) {
  const grupos = [...new Set(pca.puntos.map((p) => p.grupo))].sort((a, b) => a - b);
  const [v1, v2] = pca.varianza;
  const ex = escalaRedonda(
    pca.puntos.map((p) => p.x),
    2,
  );
  const ey = escalaRedonda(
    pca.puntos.map((p) => p.y),
    0.2,
  );
  return (
    <Card titulo="Los distritos en dos dimensiones (PCA)" aparecer retraso={0.1}>
      <Dispersion
        alto={340}
        ejeX={{
          nombre: `Componente 1 (${formatPct(v1)})`,
          nombreTooltip: 'Componente 1',
          formato: (v) => formatConMenos(v, 0),
          ...ex,
        }}
        ejeY={{
          nombre: `Componente 2 (${formatPct(v2)})`,
          nombreTooltip: 'Componente 2',
          formato: (v) => formatConMenos(v, 1),
          ...ey,
        }}
        formatoValor={(v) => formatConMenos(v, 2)}
        series={[
          ...grupos.map((g) => ({
            clave: `g${g}`,
            nombre: NOMBRE_GRUPO[g] ?? `Grupo ${g}`,
            color: COLOR_GRUPO[g],
            radio: 4,
            puntos: pca.puntos
              .filter((p) => p.grupo === g)
              .map((p) => ({
                x: p.x,
                y: p.y,
                titulo: nombrePropio(p.distrito),
                detalle: `${nombrePropio(p.provincia)} · grupo ${p.grupo}`,
              })),
          })),
          {
            clave: 'centroides',
            nombre: 'Centro de cada grupo',
            color: 'rgb(var(--ink))',
            forma: 'cruz' as const,
            radio: 7,
            puntos: pca.centroides.map((c) => ({
              x: c.x,
              y: c.y,
              titulo: `Centro del grupo ${c.grupo}`,
            })),
          },
        ]}
      />
      <p className="mt-2 text-xs text-ink-faint">
        Cada punto es un distrito y cada X, el centro de su grupo. El análisis de componentes
        principales resume los 12 promedios mensuales de cada distrito (en logaritmo y
        estandarizados, como en k-means) en dos ejes. La componente 1 explica el {formatPct(v1)} de
        la varianza: los grupos se separan sobre todo por el nivel de consumo y casi nada por la
        forma de su curva a lo largo del año. El eje vertical está ampliado; su rango es mucho menor
        que el horizontal.
      </p>
    </Card>
  );
}

function TarjetaGrupo({ g, distritos }: { g: Grupo; distritos: Distrito[] }) {
  const provincias = Object.entries(g.provincias).sort((a, b) => b[1] - a[1]);
  // El backend da solo los nombres del grupo; la lista de distritos trae el ubigeo de cada uno.
  const miembros = distritos
    .filter((d) => d.grupo === g.grupo)
    .sort((a, b) => a.distrito.localeCompare(b.distrito, 'es'));
  const conteo = new Map<string, number>();
  for (const d of distritos) conteo.set(d.distrito, (conteo.get(d.distrito) ?? 0) + 1);
  // Hay nombres repetidos en provincias distintas (Salitral): se agrega la provincia.
  const repetidos = new Set([...conteo].filter(([, n]) => n > 1).map(([nombre]) => nombre));
  return (
    <Card
      titulo={
        <span className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 rounded-full"
            style={{ background: COLOR_GRUPO[g.grupo] }}
          />
          {NOMBRE_GRUPO[g.grupo] ?? `Grupo ${g.grupo}`}
        </span>
      }
    >
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        <dt className="text-ink-muted">Distritos</dt>
        <dd className="num text-right text-ink">{g.n_distritos}</dd>
        <dt className="text-ink-muted">Consumo medio</dt>
        <dd className="num text-right text-ink">{formatKwh(g.consumo_medio)}</dd>
        <dt className="text-ink-muted">Mes de mayor consumo</dt>
        <dd className="text-right text-ink">{MESES_LARGOS[g.max_mes - 1]}</dd>
        <dt className="text-ink-muted">Mes de menor consumo</dt>
        <dd className="text-right text-ink">{MESES_LARGOS[g.min_mes - 1]}</dd>
        <dt className="text-ink-muted">Máximo / mínimo</dt>
        <dd className="num text-right text-ink">{formatNumero(g.amplitud, 2)}</dd>
        <dt className="text-ink-muted">Suministros (dic. 2025)</dt>
        <dd className="num text-right text-ink">{formatEntero(g.suministros_dic2025)}</dd>
      </dl>
      <p className="mt-3 text-xs text-ink-faint">
        Provincias: {provincias.map(([p, n]) => `${nombrePropio(p)} (${n})`).join(', ')}
      </p>
      <ul className="mt-3 flex flex-wrap gap-1.5" aria-label={`Distritos del grupo ${g.grupo}`}>
        {miembros.map((d) => (
          <li key={d.ubigeo}>
            <Link
              href={`/distritos?ubigeo=${d.ubigeo}`}
              title={`${nombrePropio(d.distrito)} (${nombrePropio(d.provincia)})`}
              className="inline-flex h-7 items-center rounded-full border border-border px-2.5 text-xs text-ink-muted transition-colors duration-150 ease-salida hover:border-border-strong hover:text-ink"
            >
              {nombrePropio(d.distrito)}
              {repetidos.has(d.distrito) ? ` (${nombrePropio(d.provincia)})` : ''}
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function GruposView() {
  const grupos = useGrupos();
  const distritos = useDistritos();
  return (
    <UnPanel ancho="max-w-6xl">
      <Encabezado titulo="Grupos de distritos con k-means">
        Los 78 distritos se agrupan según su consumo medio de cada mes del año en 2024 y 2025 (2026
        se reserva para la prueba). El grupo de cada distrito es una variable de entrada del modelo.
      </Encabezado>
      <Cargando consulta={grupos}>
        {(g) => (
          <div className="space-y-4">
            <Seleccion g={g} />
            <Perfiles grupos={g.grupos} />
            <PlanoPCA pca={g.pca} />
            <div className="grid gap-4 lg:grid-cols-3">
              {g.grupos.map((x) => (
                <TarjetaGrupo key={x.grupo} g={x} distritos={distritos.data ?? []} />
              ))}
            </div>
          </div>
        )}
      </Cargando>
    </UnPanel>
  );
}
