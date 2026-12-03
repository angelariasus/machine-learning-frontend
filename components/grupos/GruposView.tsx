'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Cargando } from '@/components/Cargando';
import { Dendrograma } from '@/components/graficos/Dendrograma';
import { Dispersion } from '@/components/graficos/Dispersion';
import { FORMA_GRUPO, TRAZO_GRUPO } from '@/components/graficos/estilo';
import { Lineas } from '@/components/graficos/Lineas';
import { IlustracionGrupo } from '@/components/icons/viviendas';
import { UnPanel } from '@/components/layout/Paneles';
import { Card } from '@/components/ui/Card';
import { Chip, Dato, Encabezado, Pie, Tabla } from '@/components/ui/Dato';
import { Detalle } from '@/components/ui/Detalle';
import { Info } from '@/components/ui/Info';
import { useDistritos, useGrupos } from '@/hooks/useDatos';
import { cn } from '@/lib/cn';
import { COLOR_GRUPO, MESES_CORTOS, MESES_LARGOS, NOMBRE_GRUPO } from '@/lib/constants';
import { escalaRedonda } from '@/lib/graficos';
import { formatConMenos, formatEntero, formatNumero, formatPct, nombrePropio } from '@/lib/format';
import type { Distrito, Grupo, Grupos } from '@/types/api';

function Seleccion({ g }: { g: Grupos }) {
  const ks = Object.keys(g.silueta)
    .map(Number)
    .sort((a, b) => a - b);
  const filas = ks.map((k) => ({
    k,
    sse: g.codo[k],
    silueta: g.silueta[k],
    jerarquico: g.jerarquico.silueta[k],
  }));
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card titulo="Método del codo" aparecer>
        <Lineas
          datos={filas}
          x="k"
          formatoX={(v) => `k = ${v}`}
          decimales={1}
          tipo="linear"
          titulo="Método del codo: SSE según el número de grupos k"
          series={[{ clave: 'sse', nombre: 'SSE (inercia)', color: 'rgb(var(--curva-1))' }]}
          destacado={{ x: g.k, y: g.codo[g.k], texto: `k = ${g.k}` }}
          leyenda={false}
          alto={260}
        />
        <Pie
          etiqueta="Más información: método del codo"
          info="Suma de cuadrados dentro de los grupos: disminuye con fuerza hasta k = 3 y después lo hace de forma gradual."
        >
          El codo está en k = {g.k}
        </Pie>
      </Card>
      <Card titulo="Coeficiente de silueta" aparecer retraso={0.05}>
        <Lineas
          datos={filas}
          x="k"
          formatoX={(v) => `k = ${v}`}
          decimales={3}
          tipo="linear"
          titulo="Coeficiente de silueta según el número de grupos k"
          series={[
            { clave: 'silueta', nombre: 'k-means', color: 'rgb(var(--curva-1))' },
            {
              clave: 'jerarquico',
              nombre: 'Jerárquico (Ward)',
              color: 'rgb(var(--curva-5))',
              trazo: 'discontinua',
              forma: 'cuadrado',
            },
          ]}
          destacado={{
            x: g.k,
            y: g.silueta[g.k],
            texto: `k = ${g.k}: ${formatNumero(g.silueta[g.k], 3)}`,
          }}
          alto={260}
        />
        <Pie
          etiqueta="Más información: coeficiente de silueta"
          info={`Se elige el k con la mayor silueta media de k-means, entre k = ${ks[0]} y k = ${ks[ks.length - 1]}. El agrupamiento jerárquico alcanza la suya con k = ${g.jerarquico.k_silueta}.`}
        >
          Mayor silueta en k = {g.k}
        </Pie>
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
        formatoY={(v) => formatNumero(v, 0)}
        titulo="Perfil mensual de consumo de cada grupo"
        series={grupos.map((g) => ({
          clave: `g${g.grupo}`,
          nombre: `Grupo ${g.grupo} (${g.n_distritos} distritos)`,
          color: COLOR_GRUPO[g.grupo],
          trazo: TRAZO_GRUPO[g.grupo],
          forma: FORMA_GRUPO[g.grupo],
        }))}
        alto={320}
      />
      <Pie
        etiqueta="Más información: perfil mensual"
        info="Consumo medio por suministro activo de los distritos de cada grupo, en escala logarítmica. k-means usa el logaritmo de los 12 promedios mensuales de cada distrito, estandarizado mes a mes."
      >
        kWh por hogar, escala logarítmica
      </Pie>
    </Card>
  );
}

function PlanoPCA({ g }: { g: Grupos }) {
  const pca = g.pca;
  const [segun, setSegun] = useState<'kmeans' | 'jerarquico'>('kmeans');
  const grupoDe = (p: Grupos['pca']['puntos'][number]) =>
    segun === 'kmeans' ? p.grupo : (g.jerarquico.grupo[p.ubigeo] ?? p.grupo);
  const grupos = [...new Set(pca.puntos.map((p) => p.grupo))].sort((a, b) => a - b);
  const difieren = pca.puntos.filter((p) => g.jerarquico.grupo[p.ubigeo] !== p.grupo);
  const [v1, v2] = pca.varianza;
  const ex = escalaRedonda(
    pca.puntos.map((p) => p.x),
    2,
  );
  const ey = escalaRedonda(
    pca.puntos.map((p) => p.y),
    0.2,
  );
  const metodo = segun === 'kmeans' ? 'k-means' : 'jerárquico';
  return (
    <Card
      titulo="Los distritos en dos dimensiones (PCA)"
      aparecer
      retraso={0.1}
      acciones={
        <div role="group" aria-label="Colorear según" className="flex gap-1.5">
          {(
            [
              ['kmeans', 'k-means'],
              ['jerarquico', 'Jerárquico'],
            ] as const
          ).map(([valor, texto]) => (
            <button
              key={valor}
              type="button"
              aria-pressed={segun === valor}
              onClick={() => setSegun(valor)}
              className={cn(
                'inline-flex h-10 items-center rounded-full border px-3.5 text-[15px] font-medium transition-colors duration-150 ease-salida',
                segun === valor
                  ? 'border-accent bg-accent-tint/40 text-ink ring-1 ring-accent'
                  : 'border-border-control text-ink-muted hover:border-ink-faint hover:text-ink',
              )}
            >
              {texto}
            </button>
          ))}
        </div>
      }
    >
      <Dispersion
        alto={380}
        titulo={`Distritos en el plano de las dos primeras componentes, coloreados según ${metodo}`}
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
          ...grupos.map((k) => ({
            clave: `g${k}`,
            nombre: `${NOMBRE_GRUPO[k] ?? `Grupo ${k}`}`,
            color: COLOR_GRUPO[k],
            forma: FORMA_GRUPO[k],
            radio: 5.5,
            opacidad: 0.9,
            puntos: pca.puntos
              .filter((p) => grupoDe(p) === k)
              .map((p) => ({
                x: p.x,
                y: p.y,
                titulo: nombrePropio(p.distrito),
                detalle: `${nombrePropio(p.provincia)} · k-means ${p.grupo} · jerárquico ${g.jerarquico.grupo[p.ubigeo]}`,
              })),
          })),
          {
            clave: 'difieren',
            nombre: 'Asignados distinto por cada método',
            color: 'rgb(var(--ink))',
            forma: 'anillo' as const,
            radio: 10,
            puntos: difieren.map((p) => ({
              x: p.x,
              y: p.y,
              titulo: nombrePropio(p.distrito),
              detalle: `k-means ${p.grupo} · jerárquico ${g.jerarquico.grupo[p.ubigeo]}`,
            })),
          },
          ...(segun === 'kmeans'
            ? [
                {
                  clave: 'centroides',
                  nombre: 'Centro de cada grupo',
                  color: 'rgb(var(--ink))',
                  forma: 'cruz' as const,
                  radio: 9,
                  puntos: pca.centroides.map((c) => ({
                    x: c.x,
                    y: c.y,
                    titulo: `Centro del grupo ${c.grupo}`,
                  })),
                },
              ]
            : []),
        ]}
      />
      <Pie
        etiqueta="Más información: los distritos en dos dimensiones"
        info={
          <ul>
            <li>
              Cada punto es un distrito, coloreado según su grupo de {metodo}
              {segun === 'kmeans' ? ', y cada X es el centro de un grupo' : ''}. Los{' '}
              {difieren.length} distritos con anillo están en la frontera entre los grupos 2 y 3.
            </li>
            <li>
              El análisis de componentes principales resume los 12 promedios mensuales de cada
              distrito (en logaritmo y estandarizados, como en k-means) en dos ejes. La componente 1
              explica el {formatPct(v1)} de la varianza: los grupos se separan sobre todo por el
              nivel de consumo.
            </li>
            <li>El eje vertical está ampliado; su rango es mucho menor que el horizontal.</li>
          </ul>
        }
      >
        Cada punto es un distrito · anillo: {difieren.length} asignados distinto
      </Pie>
    </Card>
  );
}

function Jerarquico({ g }: { g: Grupos }) {
  const j = g.jerarquico;
  const grupoKm = new Map(g.pca.puntos.map((p) => [p.ubigeo, p.grupo]));
  const colores = j.dendrograma.hojas.map((u) => COLOR_GRUPO[grupoKm.get(u) ?? 0] ?? 'gray');
  const formas = j.dendrograma.hojas.map((u) => FORMA_GRUPO[grupoKm.get(u) ?? 0] ?? 'circulo');
  const gruposKm = [...new Set(grupoKm.values())].sort((a, b) => a - b);
  const filas = Object.keys(j.coincidencias).sort();
  const columnas = Object.keys(j.coincidencias[filas[0]]).sort();
  const iguales = filas.reduce((s, f) => s + (j.coincidencias[f][f] ?? 0), 0);
  return (
    <Card titulo="Contraste con el agrupamiento jerárquico (Ward)" aparecer retraso={0.1}>
      <Dendrograma
        icoord={j.dendrograma.icoord}
        dcoord={j.dendrograma.dcoord}
        nombres={j.dendrograma.nombres.map(nombrePropio)}
        colores={colores}
        formas={formas}
        leyenda={gruposKm.map((k) => ({
          tipo: 'punto' as const,
          nombre: `${NOMBRE_GRUPO[k] ?? `Grupo ${k}`} (k-means)`,
          color: COLOR_GRUPO[k],
          forma: FORMA_GRUPO[k] ?? 'circulo',
        }))}
        corte={{ altura: j.altura_corte, texto: `Corte en ${j.k} grupos` }}
        etiquetaY="Distancia de Ward"
      />
      <Pie
        etiqueta="Más información: dendrograma"
        info="El agrupamiento jerárquico une paso a paso los distritos más parecidos (con los mismos perfiles que k-means); la altura de cada unión indica cuánto aumenta la varianza dentro del grupo. El color del nombre es el grupo que le asignó k-means."
      >
        Color del nombre: grupo de k-means
      </Pie>
      <div className="mt-4 grid gap-4 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <Tabla>
            <caption className="mb-2 text-left text-sm text-ink-muted">
              k-means (filas) frente a jerárquico (columnas)
            </caption>
            <thead>
              <tr>
                <th scope="col">k-means</th>
                {columnas.map((c) => (
                  <th key={c} scope="col" className="!text-right">
                    Jerárquico {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => (
                <tr key={f}>
                  <td className="whitespace-nowrap text-ink">
                    <span className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 rounded-full"
                        style={{ background: COLOR_GRUPO[Number(f)] }}
                      />
                      Grupo {f}
                    </span>
                  </td>
                  {columnas.map((c) => (
                    <td
                      key={c}
                      className={`num text-right ${f === c ? 'font-semibold text-ink' : 'text-ink-muted'}`}
                    >
                      {j.coincidencias[f][c]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </Tabla>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:col-span-2 lg:grid-cols-1">
          <Dato
            etiqueta="Distritos en el mismo grupo"
            valor={`${iguales} de ${g.pca.puntos.length}`}
            destacado
            nota={<Chip>ARI {formatNumero(j.ari, 3)}</Chip>}
            info="Índice de Rand ajustado (ARI): 1 = agrupamientos idénticos; 0 = azar.\"
          />
          <Dato
            etiqueta={`Silueta del jerárquico con ${j.k} grupos`}
            valor={formatNumero(j.silueta[j.k], 3)}
            nota={<Chip>k-means {formatNumero(g.silueta[g.k], 3)}</Chip>}
            info={`Mayor silueta del jerárquico: k = ${j.k_silueta} (${formatNumero(j.silueta[j.k_silueta], 3)}).`}
          />
        </div>
      </div>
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
        <span className="flex items-center gap-3 text-lg">
          <IlustracionGrupo grupo={g.grupo} size={56} />
          {NOMBRE_GRUPO[g.grupo] ?? `Grupo ${g.grupo}`}
        </span>
      }
      acciones={
        <Info etiqueta={`Más información: grupo ${g.grupo}`}>
          <ul>
            <li>Máximo / mínimo mensual: {formatNumero(g.amplitud, 2)}.</li>
            <li>Hogares en diciembre de 2025: {formatEntero(g.suministros_dic2025)}.</li>
            <li>
              Provincias: {provincias.map(([p, n]) => `${nombrePropio(p)} (${n})`).join(', ')}.
            </li>
          </ul>
        </Info>
      }
    >
      <div className="mb-3 grid grid-cols-2 gap-3">
        <div>
          <p className="text-[15px] font-semibold text-ink-muted">Consumo medio</p>
          <p className="num font-semibold text-accent">
            <span className="text-cifra">{formatNumero(g.consumo_medio, 1)}</span>
            <span className="text-lg font-medium"> kWh</span>
          </p>
        </div>
        <div>
          <p className="text-[15px] font-semibold text-ink-muted">Distritos</p>
          <p className="num text-cifra font-semibold text-ink">{g.n_distritos}</p>
        </div>
      </div>
      <p className="num flex flex-wrap gap-x-4 border-t border-border pt-3 text-[15px] text-ink">
        <span>
          <span aria-hidden="true" className="text-[0.8em] text-ink-muted">
            ▲
          </span>
          <span className="sr-only">Mes de mayor consumo:</span> {MESES_LARGOS[g.max_mes - 1]}
        </span>
        <span>
          <span aria-hidden="true" className="text-[0.8em] text-ink-muted">
            ▼
          </span>
          <span className="sr-only">Mes de menor consumo:</span> {MESES_LARGOS[g.min_mes - 1]}
        </span>
      </p>
      <Detalle
        etiqueta={`Ver los ${miembros.length} distritos`}
        etiquetaAbierto="Ocultar distritos"
        className="mt-2"
      >
        <ul className="flex flex-wrap gap-1.5" aria-label={`Distritos del grupo ${g.grupo}`}>
          {miembros.map((d) => (
            <li key={d.ubigeo}>
              <Link
                href={`/distritos?ubigeo=${d.ubigeo}`}
                title={`${nombrePropio(d.distrito)} (${nombrePropio(d.provincia)})`}
                className="inline-flex h-8 items-center rounded-full border border-border px-3 text-sm text-ink-muted transition-colors duration-150 ease-salida hover:border-border-strong hover:text-ink"
              >
                {nombrePropio(d.distrito)}
                {repetidos.has(d.distrito) ? ` (${nombrePropio(d.provincia)})` : ''}
              </Link>
            </li>
          ))}
        </ul>
      </Detalle>
    </Card>
  );
}

export function GruposView() {
  const grupos = useGrupos();
  const distritos = useDistritos();
  return (
    <UnPanel ancho="max-w-6xl">
      <Encabezado
        titulo="Grupos de distritos con k-means"
        info="Según su consumo medio de cada mes del año en 2024 y 2025 (2026 se reserva para la prueba). El grupo de cada distrito es una variable de entrada del modelo."
      >
        78 distritos agrupados por su consumo mensual
      </Encabezado>
      <Cargando consulta={grupos}>
        {(g) => (
          <div className="space-y-4">
            {/* Las tarjetas van primero: sirven de leyenda de los grupos en toda la vista. */}
            <div className="grid gap-4 lg:grid-cols-3">
              {g.grupos.map((x) => (
                <TarjetaGrupo key={x.grupo} g={x} distritos={distritos.data ?? []} />
              ))}
            </div>
            <Seleccion g={g} />
            <Perfiles grupos={g.grupos} />
            <PlanoPCA g={g} />
            <Jerarquico g={g} />
          </div>
        )}
      </Cargando>
    </UnPanel>
  );
}
