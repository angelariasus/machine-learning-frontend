import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { UnPanel } from '@/components/layout/Paneles';
import { Chip, Tabla } from '@/components/ui/Dato';
import { Detalle } from '@/components/ui/Detalle';
import { Info } from '@/components/ui/Info';
import { REPO_BACKEND_URL, REPO_URL } from '@/lib/constants';
import { REFERENCIAS } from '@/lib/referencias';

export const metadata: Metadata = { title: 'Método' };

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold text-ink">{titulo}</h2>
      {children}
    </section>
  );
}

/** Una línea corta con el detalle completo detrás de un «ⓘ». */
function Linea({ children, info, tema }: { children: ReactNode; info: ReactNode; tema: string }) {
  return (
    <p className="flex flex-wrap items-center gap-x-1 text-base text-ink">
      {children}
      <Info etiqueta={`Más información: ${tema}`}>{info}</Info>
    </p>
  );
}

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

/*
 * Conceptos que suelen preguntarse, cada uno con un ejemplo del proyecto. Todas las cifras salen
 * del backend (ml/config.py, ml/corridas.py, ml/modelos.py, ml/agrupamiento.py) y de
 * resultados/resultados.json.
 */
const CONCEPTOS: [string, string, string, ReactNode, ReactNode][] = [
  [
    'Aprendizaje supervisado y no supervisado',
    'Supervisado: aprende de ejemplos con respuesta. No supervisado: busca estructura sin ella.',
    '11 regresiones · k-means · DBSCAN',
    'En el supervisado, el modelo aprende de ejemplos con la respuesta conocida; en el no supervisado no hay respuesta y se buscan estructuras en los datos.',
    <>
      Supervisado: once modelos de regresión aprenden del consumo real de cada distrito-mes. No
      supervisado: k-means forma 3 grupos con los 78 distritos y DBSCAN marca 30 de 1716
      distrito-meses como atípicos.
    </>,
  ],
  [
    'Regresión y clasificación',
    'La clasificación predice una categoría; la regresión, un número.',
    'Piura, nov 2026: 189,8 kWh',
    'La clasificación predice una categoría (sí o no, grupo A o B); la regresión predice un número.',
    <>
      Es regresión porque se pronostica una cantidad continua: el consumo medio en kWh de los
      hogares de cada distrito, por ejemplo 189,8 kWh para Piura en noviembre de 2026.
    </>,
  ],
  [
    'Variable objetivo y características',
    'Objetivo: lo que se predice. Características: los datos de entrada.',
    'Objetivo: cambio frente al mes anterior',
    'La variable objetivo es lo que se quiere predecir; las características (variables de entrada) son los datos con que se predice.',
    <>
      Objetivo del modelo adoptado: la variación ln(yₜ / yₜ₋₁) del consumo frente al mes anterior.
      Entradas: las variaciones del mes anterior, ln(yₜ₋₁ / yₜ₋₂), y del mismo mes del año anterior,
      ln(yₜ₋₁₂ / yₜ₋₁₃); la razón de días facturados, los suministros, los recibos en cero, el mes,
      la provincia y el grupo k-means. La corrida 1 usa los rezagos t − 1, t − 2 y t − 12 del nivel.
    </>,
  ],
  [
    'Entrenamiento, prueba y prueba temporal',
    'Se entrena con el pasado y se prueba con el futuro.',
    'Entrena 2025 · prueba 2026',
    'El modelo se ajusta con los datos de entrenamiento y se evalúa con datos que no vio. En un pronóstico, la prueba honesta es temporal: entrenar con el pasado y probar con el futuro.',
    <>
      Esquema A: división aleatoria 80/20 (1310 y 328 filas). Esquema B: entrenamiento de febrero a
      diciembre de 2025 (858) y prueba de enero a octubre de 2026 (780). En la corrida 1, la
      regresión lineal tuvo un MAE de 2,40 kWh en la validación cruzada, pero de 5,77 kWh en 2026.
    </>,
  ],
  [
    'Semilla (random_state)',
    'Fija el azar para repetir el mismo resultado.',
    'random_state = 42',
    'Número que inicia el generador de números aleatorios. Con la misma semilla, los datos y el código, el resultado se repite exactamente; fijarla permite que otro obtenga las mismas cifras.',
    <>
      Se usó random_state = 42 en la división 80/20, las particiones de la validación cruzada,
      k-means, el árbol, Random Forest, Gradient Boosting, XGBoost, la red neuronal, el bootstrap y
      la importancia por permutación. El valor 42 es solo una convención.
    </>,
  ],
  [
    'Validación cruzada k = 5',
    'Cinco rondas: entrena con 4 partes y valida con 1.',
    'SVR: MAE 2,23 kWh',
    'Se divide el entrenamiento en 5 partes; se entrena 5 veces, cada vez con 4 partes, y se valida con la que queda. El promedio de los 5 errores es más estable que una sola división.',
    <>
      Se usa para elegir los hiperparámetros y para comparar modelos. Con sus valores por defecto,
      el SVR promedió un MAE de 2,23 kWh en las 5 particiones (corrida 2, esquema B).
    </>,
  ],
  [
    'Sobreajuste y subajuste (sesgo y varianza)',
    'Sobreajuste: memoriza el ruido. Subajuste: es demasiado simple.',
    'Árbol: profundidad 10, no sin límite',
    'Sobreajuste: el modelo memoriza el ruido del entrenamiento y falla con datos nuevos (mucha varianza). Subajuste: es tan simple que falla en ambos (mucho sesgo).',
    <>
      Para el árbol de decisión, la búsqueda eligió profundidad 10 con al menos 10 ejemplos por
      hoja, no el árbol sin límite. En el otro extremo, la regresión lineal (MAE 3,64 kWh) queda por
      detrás del SVR (3,15 kWh) en 2026.
    </>,
  ],
  [
    'Hiperparámetros y búsqueda en malla',
    'Se fijan antes de entrenar; la malla prueba todas las combinaciones.',
    'SVR: C = 1, ε = 0,1 (60 ajustes)',
    'Los hiperparámetros se fijan antes de entrenar (no se aprenden de los datos). La búsqueda en malla prueba todas las combinaciones de una lista y se queda con la de menor error en la validación cruzada.',
    <>
      SVR: C de 0,1 a 100 y ε de 0,01 a 0,5, 12 combinaciones por 5 particiones, 60 ajustes. Se
      eligió C = 1 y ε = 0,1.
    </>,
  ],
  [
    'Estandarización',
    'Media 0 y desviación 1: ninguna variable domina.',
    'KNN, SVR, k-means y red neuronal',
    'Restar la media y dividir entre la desviación estándar: cada variable queda con media 0 y desviación 1. Sin ella, la variable de valores más grandes domina las distancias.',
    <>
      KNN y k-means comparan distancias, el SVR con kernel RBF también y la red neuronal aprende por
      gradiente: por eso se estandariza dentro del pipeline, con la media y la desviación del
      entrenamiento. k-means y DBSCAN estandarizan sus propias variables.
    </>,
  ],
  [
    'Línea base ingenua',
    'Repetir el mes anterior: el mínimo que hay que superar.',
    'Ingenuo 4,29 → SVR 3,15 kWh',
    'Un pronóstico sin aprendizaje que todo modelo debe superar. El más simple repite el valor del mes anterior.',
    <>
      En 2026, repetir el mes anterior da un MAE de 4,29 kWh; el SVR, de 3,15 kWh: 26,5 % menos
      error. Repetir el mismo mes del año anterior da 9,05 kWh.
    </>,
  ],
  [
    'MAE, RMSE y R²',
    'Error medio, error que castiga lo grande y variación explicada.',
    'MAE 3,15 · RMSE 5,22 · R² 0,986',
    'MAE: promedio del error absoluto, en kWh. RMSE: raíz del error cuadrático medio; castiga más los errores grandes. R²: proporción de la variación del consumo que explica el modelo (1 es perfecto).',
    <>
      SVR en 2026: MAE 3,15 kWh, RMSE 5,22 kWh y R² 0,986. El R² es alto porque los distritos
      difieren mucho entre sí (de 16 a 262 kWh); el MAE dice más sobre el error de un pronóstico.
    </>,
  ],
  [
    'Cómo se eligieron k y ε',
    'k: codo y silueta. ε: rodilla de la curva k-distancia.',
    'k = 3 · ε = 0,837',
    'k (grupos de k-means): método del codo y coeficiente de silueta, de k = 2 a 10. ε (radio de DBSCAN): rodilla de la curva de distancias al vecino k-ésimo, ordenadas de menor a mayor.',
    <>
      La suma de cuadrados cae de 330 a 126 entre k = 2 y k = 3 y después baja poco; la silueta es
      máxima con k = 3 (0,587). Para DBSCAN, min_samples = 2 × 3 variables = 6 y la rodilla de la
      distancia al 6.º vecino (contando el propio punto) da ε = 0,837.
    </>,
  ],
  [
    'Gradiente descendente y ecuación normal',
    'La ecuación normal resuelve de una vez; el gradiente, paso a paso.',
    'α = 0,1: iteración 674',
    'Ambos ajustan la regresión lineal minimizando el error cuadrático medio. La ecuación normal lo resuelve de una vez, θ = (XᵀX)⁺Xᵀy; el gradiente descendente avanza paso a paso en contra de la pendiente, con una tasa de aprendizaje α.',
    <>
      En la corrida 2, con α = 0,1, el gradiente llega al costo de la ecuación normal en la
      iteración 674 y ambos dan el mismo MAE (3,64 kWh). En la corrida 1, con α = 0,5, diverge en la
      iteración 348.
    </>,
  ],
];

/** «… {i}Revista, 12{/i}, 1–5 …» → texto con la parte en cursiva. */
function Referencia({ texto }: { texto: string }) {
  const partes = texto.split(/\{i\}|\{\/i\}/);
  return <>{partes.map((parte, i) => (i % 2 === 1 ? <i key={i}>{parte}</i> : parte))}</>;
}

export default function MetodoPage() {
  return (
    <UnPanel ancho="max-w-4xl" className="space-y-8 pb-12">
      <header>
        <h1 className="text-2xl font-semibold text-ink">Método</h1>
        <p className="mt-1 flex items-center gap-1 text-base text-ink-muted">
          Sistemas Inteligentes · UNMSM · Grupo 6 · ODS 7
          <Info etiqueta="Más información: el proyecto">
            Proyecto de aprendizaje automático del curso de Sistemas Inteligentes (UNMSM, Grupo 6),
            sobre el uso de la energía en la vivienda (ODS 7; Naciones Unidas, 2015).
          </Info>
        </p>
      </header>

      <Seccion titulo="Problema">
        <Linea
          tema="el problema"
          info={
            <>
              Es un problema de regresión: pronosticar el consumo medio mensual de los hogares con
              tarifa BT5B de cada distrito de Piura y Tumbes. La unidad de análisis es el
              distrito-mes, porque los datos publicados no identifican al mismo suministro de un mes
              a otro. Se complementa con técnicas no supervisadas: k-means, para agrupar los
              distritos por su perfil estacional, contrastado con un agrupamiento jerárquico y
              visualizado con PCA, y DBSCAN, para detectar meses atípicos.
            </>
          }
        >
          Regresión del consumo por distrito-mes, más k-means y DBSCAN
        </Linea>
      </Seccion>

      <Seccion titulo="Datos">
        <Linea
          tema="los datos"
          info={
            <>
              Conjunto de datos <i>Consumo energético de clientes Enosa [Distriluz - DLZ]</i>, de la
              Plataforma Nacional de Datos Abiertos (ENOSA, 2026): 34 archivos mensuales, de enero
              de 2024 a octubre de 2026. Los datos personales se descartan al leer cada archivo
              (Congreso de la República del Perú, 2011).
            </>
          }
        >
          ENOSA, datos abiertos, enero de 2024 a octubre de 2026 ·{' '}
          <Link href="/datos" className="text-accent underline underline-offset-2">
            Ver Datos
          </Link>
        </Linea>
      </Seccion>

      <Seccion titulo="Algoritmos">
        <Tabla>
          <thead>
            <tr>
              <th scope="col">Técnica</th>
              <th scope="col">Respaldo</th>
            </tr>
          </thead>
          <tbody>
            {METODOS.map(([t, , r]) => (
              <tr key={t}>
                <td className="font-medium text-ink">{t}</td>
                <td className="text-ink-muted">{r}</td>
              </tr>
            ))}
          </tbody>
        </Tabla>
        <Detalle
          etiqueta="Ver la configuración de cada técnica"
          etiquetaAbierto="Ocultar la configuración"
        >
          <dl className="grid gap-x-4 gap-y-1.5 text-[15px] sm:grid-cols-[auto_1fr]">
            {METODOS.map(([t, c]) => (
              <div key={t} className="contents">
                <dt className="font-medium text-ink">{t}</dt>
                <dd className="text-ink-muted">{c}</dd>
              </div>
            ))}
          </dl>
        </Detalle>
        <Linea
          tema="el modelo adoptado"
          info={
            <>
              Se compararon dos formulaciones. La corrida 1 pronostica el nivel del consumo; la
              corrida 2, su variación logarítmica respecto del mes anterior, ln(yₜ / yₜ₋₁), y
              recupera el pronóstico en kWh como yₜ₋₁ · exp(predicción). Con la prueba temporal de
              2026 solo la corrida 2 supera al pronóstico ingenuo. Se adoptó el modelo de menor MAE
              en esa prueba, el SVR, aunque su ventaja sobre Random Forest, KNN y XGBoost no es
              significativa según el bootstrap. Se implementó con scikit-learn, XGBoost, SciPy,
              NumPy y pandas (Pedregosa et al., 2011; Chen y Guestrin, 2016; Virtanen et al., 2020;
              Harris et al., 2020; McKinney, 2010).
            </>
          }
        >
          Adoptado: SVR, el de menor error en 2026
        </Linea>
      </Seccion>

      <Seccion titulo="Pronóstico del mes siguiente">
        <Linea
          tema="el pronóstico del mes siguiente"
          info={
            <>
              El backend reentrena el modelo adoptado (SVR) con todos los distrito-meses que tienen
              rezagos completos y pronostica el mes posterior al último publicado. Dos entradas de
              ese mes aún no se conocen: el número de suministros se toma igual al del último mes, y
              los días facturados son los del último mes o los que se indiquen en la vista de cada
              distrito.
            </>
          }
        >
          El SVR se reentrena con todos los meses y pronostica el siguiente
        </Linea>
      </Seccion>

      <Seccion titulo="Conceptos de aprendizaje automático">
        <dl className="grid gap-3 md:grid-cols-2">
          {CONCEPTOS.map(([termino, corta, chip, definicion, ejemplo]) => (
            <div key={termino} className="rounded-lg border border-border bg-surface/80 p-4">
              <dt className="flex items-start justify-between gap-2 text-base font-semibold text-ink">
                {termino}
                <Info etiqueta={`Más información: ${termino}`} className="-mr-1.5 -mt-0.5">
                  <p>{definicion}</p>
                  <p className="mt-1.5">
                    <span className="font-semibold">En Pulso: </span>
                    {ejemplo}
                  </p>
                </Info>
              </dt>
              <dd className="mt-1 text-[15px] leading-snug text-ink-muted">
                <p>{corta}</p>
                <p className="mt-2">
                  <span className="sr-only">En Pulso: </span>
                  <Chip className="whitespace-normal text-ink">{chip}</Chip>
                </p>
              </dd>
            </div>
          ))}
        </dl>
      </Seccion>

      <Seccion titulo="Código">
        <p className="text-base text-ink">
          <a href={REPO_URL} className="text-accent underline underline-offset-2">
            Frontend
          </a>{' '}
          ·{' '}
          <a href={REPO_BACKEND_URL} className="text-accent underline underline-offset-2">
            Backend
          </a>
          <span className="text-ink-muted"> (preprocesamiento, corridas y API)</span>
        </p>
      </Seccion>

      <Seccion titulo="Referencias">
        <Detalle
          etiqueta={`Ver las ${REFERENCIAS.length} referencias`}
          etiquetaAbierto="Ocultar referencias"
        >
          <ul className="space-y-2">
            {REFERENCIAS.map((r) => (
              <li key={r} className="pl-6 -indent-6 text-sm text-ink-muted">
                <Referencia texto={r} />
              </li>
            ))}
          </ul>
        </Detalle>
      </Seccion>
    </UnPanel>
  );
}
