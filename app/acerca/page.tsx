import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { UnPanel } from '@/components/layout/Paneles';
import { Tabla } from '@/components/ui/Dato';
import { REPO_BACKEND_URL, REPO_URL } from '@/lib/constants';
import { REFERENCIAS } from '@/lib/referencias';

export const metadata: Metadata = { title: 'Acerca del método' };

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-base font-semibold text-ink">{titulo}</h2>
      {children}
    </section>
  );
}

const p = 'text-sm text-ink-muted';

const METODOS: [string, string, string][] = [
  [
    'Atípicos de los recibos',
    'Cercas de Tukey a 3 RIC sobre el logaritmo del consumo',
    'Tukey (1977)',
  ],
  [
    'Regresión lineal',
    'Ecuación normal (pseudoinversa) y gradiente descendiente de lote completo, α = 0,01; 0,1 y 0,5',
    'Hastie et al. (2009); Bottou et al. (2018)',
  ],
  ['Ridge', 'Penalización L2, α elegido entre 0,01 y 100', 'Hoerl y Kennard (1970)'],
  ['Lasso', 'Penalización L1, α elegido entre 0,0001 y 10', 'Tibshirani (1996)'],
  [
    'Árbol de decisión',
    'Profundidad 3, 5, 10 o sin límite; mínimo 1, 5 o 10 ejemplos por hoja',
    'Breiman et al. (1984/2017)',
  ],
  ['KNN', '3 a 40 vecinos, pesos uniformes o por distancia', 'Altman (1992)'],
  [
    'SVR (adoptado)',
    'Kernel RBF; C de 0,1 a 100 y ε de 0,01 a 0,5 sobre el objetivo estandarizado',
    'Smola y Schölkopf (2004)',
  ],
  [
    'Red neuronal (MLP)',
    'Una capa de 32 o dos de 64 y 32 neuronas; regularización L2; parada temprana',
    'Rumelhart et al. (1986)',
  ],
  [
    'Random Forest',
    '200 o 500 árboles; profundidad y tamaño mínimo de hoja por búsqueda en rejilla',
    'Breiman (2001); Probst et al. (2019)',
  ],
  ['Gradient Boosting', '200 o 500 árboles, tasa 0,03 o 0,1, profundidad 2 a 4', 'Friedman (2001)'],
  [
    'XGBoost',
    '200 o 500 árboles, tasa 0,03 o 0,1, profundidad 3 o 6, submuestreo 0,8 o 1',
    'Chen y Guestrin (2016)',
  ],
  [
    'Comparación del adoptado',
    'Bootstrap por distrito (2000 réplicas) de la diferencia de MAE en 2026',
    'Efron y Tibshirani (1994)',
  ],
  [
    'k-means',
    'Perfil de 12 meses por distrito, k de 2 a 10, elegido con la silueta',
    'Lloyd (1982); Rousseeuw (1987)',
  ],
  [
    'Agrupamiento jerárquico',
    'Enlace de Ward sobre los mismos perfiles; comparado con k-means con el índice de Rand ajustado',
    'Ward (1963); Hubert y Arabie (1985)',
  ],
  [
    'PCA',
    'Proyección de los perfiles de k-means sobre dos componentes, solo para visualizarlos',
    'Jolliffe y Cadima (2016)',
  ],
  [
    'DBSCAN',
    'min_samples = 2 × dimensión; ε en la rodilla de la curva k-distancia',
    'Ester et al. (1996); Schubert et al. (2017)',
  ],
  [
    'Validación',
    'División aleatoria 80/20 con validación cruzada k = 5 y prueba temporal en 2026',
    'Arlot y Celisse (2010); Bergmeir et al. (2018)',
  ],
  [
    'Métricas y referencias',
    'MAE, RMSE y R² en kWh frente a pronósticos ingenuos',
    'Hyndman y Koehler (2006); Hyndman y Athanasopoulos (2021)',
  ],
];

/** «… {i}Revista, 12{/i}, 1–5 …» → texto con la parte en cursiva. */
function Referencia({ texto }: { texto: string }) {
  const partes = texto.split(/\{i\}|\{\/i\}/);
  return <>{partes.map((parte, i) => (i % 2 === 1 ? <i key={i}>{parte}</i> : parte))}</>;
}

export default function AcercaPage() {
  return (
    <UnPanel ancho="max-w-4xl" className="space-y-8 pb-12">
      <header>
        <h1 className="text-xl font-semibold text-ink">Acerca del método</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Proyecto de aprendizaje automático del curso de Sistemas Inteligentes (UNMSM, Grupo 6),
          sobre el uso de la energía en la vivienda (ODS 7; Naciones Unidas, 2015).
        </p>
      </header>

      <Seccion titulo="Problema">
        <p className={p}>
          Es un problema de regresión: pronosticar el consumo medio mensual de los hogares con
          tarifa BT5B de cada distrito de Piura y Tumbes. La unidad de análisis es el distrito-mes,
          porque los datos publicados no identifican al mismo suministro de un mes a otro. Se
          complementa con técnicas no supervisadas: k-means, para agrupar los distritos por su
          perfil estacional, contrastado con un agrupamiento jerárquico y visualizado con PCA, y
          DBSCAN, para detectar meses atípicos.
        </p>
      </Seccion>

      <Seccion titulo="Datos">
        <p className={p}>
          Conjunto de datos <i>Consumo energético de clientes Enosa [Distriluz - DLZ]</i>, de la
          Plataforma Nacional de Datos Abiertos, bajo la licencia Open Data Commons Open Database
          License (ENOSA, 2026). Se usaron los 34 archivos mensuales, de enero de 2024 a octubre de
          2026. Los nombres de los distritos se muestran como vienen normalizados en el panel, en
          mayúsculas y sin tildes, solo con otra caja.
        </p>
        <p className={p}>
          Seis meses se publicaron sin anonimizar. El proyecto usa solo las columnas no personales:
          el número de servicio, el nombre, la dirección y el documento de identidad se descartan al
          leer cada línea y nunca se guardan, en línea con la Ley N.° 29733 de Protección de Datos
          Personales (Congreso de la República del Perú, 2011). Esta aplicación solo recibe cifras
          agregadas por distrito.
        </p>
      </Seccion>

      <Seccion titulo="Algoritmos">
        <Tabla>
          <thead>
            <tr>
              <th scope="col">Técnica</th>
              <th scope="col">Configuración</th>
              <th scope="col">Respaldo</th>
            </tr>
          </thead>
          <tbody>
            {METODOS.map(([t, c, r]) => (
              <tr key={t}>
                <td className="font-medium text-ink">{t}</td>
                <td className="text-ink-muted">{c}</td>
                <td className="text-ink-muted">{r}</td>
              </tr>
            ))}
          </tbody>
        </Tabla>
        <p className={p}>
          Se compararon dos formulaciones. La corrida 1 pronostica el nivel del consumo; la corrida
          2, su variación logarítmica respecto del mes anterior, ln(yₜ / yₜ₋₁), y recupera el
          pronóstico en kWh como yₜ₋₁ · exp(predicción). Con la prueba temporal de 2026 solo la
          corrida 2 supera al pronóstico ingenuo. Se adoptó el modelo de menor MAE en esa prueba, el
          SVR, aunque su ventaja sobre Random Forest, KNN y XGBoost no es significativa según el
          bootstrap. Se implementó con scikit-learn, XGBoost, SciPy, NumPy y pandas (Pedregosa et
          al., 2011; Chen y Guestrin, 2016; Virtanen et al., 2020; Harris et al., 2020; McKinney,
          2010).
        </p>
      </Seccion>

      <Seccion titulo="Pronóstico del mes siguiente">
        <p className={p}>
          El backend reentrena el modelo adoptado (SVR) con todos los distrito-meses que tienen
          rezagos completos y pronostica el mes posterior al último publicado. Dos entradas de ese
          mes aún no se conocen: el número de suministros se toma igual al del último mes, y los
          días facturados son los del último mes o los que se indiquen en la vista de cada distrito.
        </p>
      </Seccion>

      <Seccion titulo="Código">
        <p className={p}>
          Frontend:{' '}
          <a href={REPO_URL} className="text-accent underline-offset-2 hover:underline">
            machine-learning-frontend
          </a>
          . Backend, con el preprocesamiento, las corridas y la API:{' '}
          <a href={REPO_BACKEND_URL} className="text-accent underline-offset-2 hover:underline">
            machine-learning-backend
          </a>
          .
        </p>
      </Seccion>

      <Seccion titulo="Referencias">
        <ul className="space-y-2">
          {REFERENCIAS.map((r) => (
            <li key={r} className="pl-6 -indent-6 text-sm text-ink-muted">
              <Referencia texto={r} />
            </li>
          ))}
        </ul>
      </Seccion>
    </UnPanel>
  );
}
