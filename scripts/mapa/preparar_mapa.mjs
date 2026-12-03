/**
 * Prepara la geometría del mapa de distritos de Piura y Tumbes (public/mapa/piura-tumbes.json).
 *
 * Entrada: GeoJSON de los 78 distritos (EPSG:4326) descargado de la capa «Distritos_INEI_2025_IDE_2024»
 * (límites del INEI 2025) publicada por el PNUD en
 * https://geosmarthosting.undp.org/arcgis/rest/services/Hosted/Distritos_INEI_2025_IDE_2024/FeatureServer
 *
 * Uso:  node scripts/mapa/preparar_mapa.mjs <distritos.geojson> [porcentaje=9%]
 *
 * mapshaper se usa una sola vez con npx (no es dependencia del proyecto). Simplifica la topología
 * (los bordes compartidos quedan idénticos: sin huecos ni solapes), conserva todas las formas
 * (keep-shapes), disuelve provincias y departamentos a partir de los distritos ya simplificados y
 * calcula un punto interior de cada polígono para el recuadro emergente y las etiquetas.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MAPSHAPER = 'mapshaper@0.8.17';
/** 4 decimales ≈ 11 m: muy por debajo de un píxel a la escala del mapa. */
const DECIMALES = 4;

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const entrada = process.argv[2];
const porcentaje = process.argv[3] ?? '9%';
if (!entrada) {
  console.error('Uso: node scripts/mapa/preparar_mapa.mjs <distritos.geojson> [porcentaje]');
  process.exit(1);
}

const tmp = mkdtempSync(path.join(tmpdir(), 'mapa-'));
try {
  const comandos = [
    '-i',
    path.resolve(entrada),
    'name=distritos',
    '-simplify',
    `percentage=${porcentaje}`,
    'keep-shapes',
    '-clean',
    '-each',
    'prov=ccdd+ccpp',
    '-dissolve',
    'prov',
    'copy-fields=ccdd,departamen,provincia',
    '+',
    'name=provincias',
    '-target',
    'distritos',
    '-dissolve',
    'ccdd',
    'copy-fields=departamen',
    '+',
    'name=departamentos',
    '-target',
    'provincias',
    '-points',
    'inner',
    '+',
    'name=puntos_provincias',
    '-target',
    'distritos',
    '-points',
    'inner',
    '+',
    'name=puntos_distritos',
    // Barras normales y sin espacios: el comando pasa por la consola (npx es un .cmd en Windows).
    '-o',
    'target=*',
    `${tmp.split(path.sep).join('/')}/`,
    'format=geojson',
    `precision=${10 ** -DECIMALES}`,
  ];
  execFileSync('npx', ['--yes', MAPSHAPER, ...comandos], { stdio: 'inherit', shell: true });

  const leer = (n) => JSON.parse(readFileSync(path.join(tmp, `${n}.json`), 'utf-8')).features;
  const r = (v) => Number(v.toFixed(DECIMALES));
  /** Anillos de un Polygon o MultiPolygon como listas planas [lon, lat, lon, lat, …]. */
  const anillos = (g) =>
    (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).flatMap((poligono) =>
      poligono.map((anillo) => anillo.slice(0, -1).flatMap(([x, y]) => [r(x), r(y)])),
    );
  const punto = (f) => f.geometry.coordinates.map(r);

  const ptsDist = new Map(leer('puntos_distritos').map((f) => [f.properties.ubigeo, punto(f)]));
  const ptsProv = new Map(leer('puntos_provincias').map((f) => [f.properties.prov, punto(f)]));

  const salida = {
    fuente:
      'INEI, límites distritales 2025 (capa Distritos_INEI_2025_IDE_2024 publicada por el PNUD). Límites referenciales.',
    url: 'https://geosmarthosting.undp.org/arcgis/rest/services/Hosted/Distritos_INEI_2025_IDE_2024/FeatureServer',
    preparado: new Date().toISOString().slice(0, 10),
    proceso: `mapshaper ${MAPSHAPER.split('@')[1]}: -simplify percentage=${porcentaje} keep-shapes, -clean, -dissolve; ${DECIMALES} decimales`,
    distritos: leer('distritos')
      .map((f) => ({
        ubigeo: f.properties.ubigeo,
        distrito: f.properties.distrito,
        provincia: f.properties.provincia,
        departamento: f.properties.departamen,
        punto: ptsDist.get(f.properties.ubigeo),
        anillos: anillos(f.geometry),
      }))
      .sort((a, b) => a.ubigeo.localeCompare(b.ubigeo)),
    provincias: leer('provincias')
      .map((f) => ({
        clave: f.properties.prov,
        provincia: f.properties.provincia,
        departamento: f.properties.departamen,
        punto: ptsProv.get(f.properties.prov),
        anillos: anillos(f.geometry),
      }))
      .sort((a, b) => a.clave.localeCompare(b.clave)),
    departamentos: leer('departamentos')
      .map((f) => ({
        clave: f.properties.ccdd,
        departamento: f.properties.departamen,
        anillos: anillos(f.geometry),
      }))
      .sort((a, b) => a.clave.localeCompare(b.clave)),
  };

  const destino = path.join(raiz, 'public', 'mapa', 'piura-tumbes.json');
  mkdirSync(path.dirname(destino), { recursive: true });
  writeFileSync(destino, JSON.stringify(salida));
  const vertices = salida.distritos.reduce(
    (s, d) => s + d.anillos.reduce((t, a) => t + a.length / 2, 0),
    0,
  );
  console.log(
    `${path.relative(raiz, destino)}: ${salida.distritos.length} distritos, ` +
      `${salida.provincias.length} provincias, ${salida.departamentos.length} departamentos, ` +
      `${vertices} vértices, ${(statSync(destino).size / 1024).toFixed(0)} KB`,
  );
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
