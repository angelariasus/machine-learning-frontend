'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/cn';
import { COLOR_GRUPO } from '@/lib/constants';
import { formatNumero, nombrePropio, sinTildes } from '@/lib/format';
import type { Distrito } from '@/types/api';

const FILTROS = [
  { valor: 0, texto: 'Todos' },
  { valor: 1, texto: 'Grupo 1' },
  { valor: 2, texto: 'Grupo 2' },
  { valor: 3, texto: 'Grupo 3' },
] as const;

/** Lista de distritos con búsqueda por nombre, provincia o ubigeo y filtro por grupo k-means. */
export function ListaDistritos({
  distritos,
  seleccionado,
  onSeleccionar,
}: {
  distritos: Distrito[];
  seleccionado: string | null;
  onSeleccionar: (ubigeo: string) => void;
}) {
  const idBusqueda = useId();
  const [texto, setTexto] = useState('');
  const [grupo, setGrupo] = useState(0);
  const lista = useRef<HTMLUListElement>(null);

  // Al abrir con ?ubigeo= el distrito elegido puede quedar fuera de vista. En escritorio la lista
  // vive en su propio panel; en móvil la lista tiene altura limitada y se desplaza solo ella.
  useEffect(() => {
    const ul = lista.current;
    const activo = ul?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!ul || !activo) return;
    if (window.matchMedia('(min-width: 1024px)').matches) {
      activo.scrollIntoView({ block: 'nearest' });
    } else {
      ul.scrollTop = activo.offsetTop - ul.clientHeight / 2 + activo.clientHeight / 2;
    }
  }, [seleccionado]);

  const visibles = useMemo(() => {
    const q = sinTildes(texto.trim());
    return distritos
      .filter((d) => grupo === 0 || d.grupo === grupo)
      .filter(
        (d) =>
          q === '' ||
          sinTildes(d.distrito).includes(q) ||
          sinTildes(d.provincia).includes(q) ||
          d.ubigeo.startsWith(q),
      )
      .sort((a, b) => a.distrito.localeCompare(b.distrito, 'es'));
  }, [distritos, texto, grupo]);

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <label htmlFor={idBusqueda} className="etiqueta block">
          Buscar distrito
        </label>
        <Input
          id={idBusqueda}
          type="search"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Nombre, provincia o ubigeo"
          autoComplete="off"
        />
      </div>
      <div role="group" aria-label="Filtrar por grupo k-means" className="flex flex-wrap gap-1.5">
        {FILTROS.map((f) => (
          <button
            key={f.valor}
            type="button"
            aria-pressed={grupo === f.valor}
            onClick={() => setGrupo(f.valor)}
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors duration-150 ease-salida',
              grupo === f.valor
                ? 'border-accent bg-accent-tint/40 text-ink'
                : 'border-border text-ink-muted hover:border-border-strong hover:text-ink',
            )}
          >
            {f.valor > 0 ? (
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full"
                style={{ background: COLOR_GRUPO[f.valor] }}
              />
            ) : null}
            {f.texto}
          </button>
        ))}
      </div>
      <p className="text-xs text-ink-faint" aria-live="polite">
        {visibles.length} de {distritos.length} distritos
      </p>
      <ul
        ref={lista}
        className="scroll-panel relative max-h-72 space-y-1 overflow-y-auto lg:max-h-none lg:overflow-visible"
        aria-label="Distritos"
      >
        {visibles.map((d) => {
          const activo = d.ubigeo === seleccionado;
          return (
            <li key={d.ubigeo}>
              <button
                type="button"
                onClick={() => onSeleccionar(d.ubigeo)}
                aria-current={activo ? 'true' : undefined}
                className={cn(
                  'flex w-full items-center gap-3 rounded-md border px-3 py-2 text-left transition-colors duration-150 ease-salida',
                  activo
                    ? 'border-border-strong bg-accent-tint/25'
                    : 'border-transparent hover:bg-surface-sunken',
                )}
              >
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 flex-shrink-0 rounded-full"
                  style={{ background: COLOR_GRUPO[d.grupo] }}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink">
                    {nombrePropio(d.distrito)}
                  </span>
                  <span className="block truncate text-xs text-ink-faint">
                    {nombrePropio(d.provincia)} · {nombrePropio(d.departamento)} · grupo {d.grupo}
                  </span>
                </span>
                <span className="num text-sm text-ink-muted">
                  {formatNumero(d.ultimo_consumo, 1)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
