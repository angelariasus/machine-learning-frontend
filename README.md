# Pulso: consumo eléctrico residencial por distrito (ODS 7)

Frontend en **Next.js 15 + React 19** del proyecto de aprendizaje automático de Sistemas Inteligentes
(UNMSM, Grupo 6). Muestra el pronóstico del consumo eléctrico medio de los hogares (tarifa BT5B) de
cada distrito de Piura y Tumbes, los grupos de distritos de **k-means**, los meses atípicos de
**DBSCAN** y la comparación de los modelos supervisados, con los datos abiertos de ENOSA.

Todo el cálculo vive en el backend
([machine-learning-backend](https://github.com/engiegarcia/machine-learning-backend)); esta interfaz
consume su API REST.

## Vistas

La navegación sigue el tipo de aprendizaje: primero lo que usa una persona (inicio y pronóstico) y
después los datos, el aprendizaje no supervisado, el supervisado y el método. Las secciones con
varias partes tienen pestañas.

| Ruta                       | Contenido                                                                                                                                                                                                                                                                                                |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/` Inicio                 | Cifras clave, serie regional real frente al pronóstico de 2026, recorrido del proyecto y mayores alzas y bajas pronosticadas para el mes siguiente                                                                                                                                                       |
| `/distritos` Pronóstico    | Mapa de los 78 distritos coloreado por pronóstico o grupo k-means (o lista con búsqueda y filtro por grupo); para cada distrito, serie mensual con los meses atípicos, prueba temporal 2026 frente al ingenuo y pronóstico del mes siguiente con días facturados ajustables (`/distritos?ubigeo=200101`) |
| `/datos`                   | Fuente y privacidad, del recibo al panel (filtrado y atípicos de Tukey) y variables del modelo                                                                                                                                                                                                           |
| `/no-supervisado/grupos`   | k-means (codo, silueta, perfiles), PCA, contraste con el agrupamiento jerárquico y distritos de cada grupo                                                                                                                                                                                               |
| `/no-supervisado/atipicos` | DBSCAN: parámetros, curva k-distancia, nube de distrito-meses con el ruido resaltado, atípicos por mes y tabla                                                                                                                                                                                           |
| `/supervisado/comparacion` | MAE de los once modelos y los ingenuos en las corridas 1 y 2 (prueba 2026) y bootstrap del modelo adoptado frente a los demás                                                                                                                                                                            |
| `/supervisado/cada-modelo` | Selector de los once modelos y el ingenuo: métricas, real frente a pronosticado y error por mes y por grupo en la prueba 2026                                                                                                                                                                            |
| `/supervisado/corridas`    | Métricas e hiperparámetros de cada corrida y esquema, validación cruzada y gradiente descendiente frente a la ecuación normal                                                                                                                                                                            |
| `/supervisado/modelo`      | Modelo adoptado (SVR): real frente a pronosticado, importancia por permutación y error por grupo y por mes                                                                                                                                                                                               |
| `/metodo`                  | Problema, algoritmos con su respaldo, pronóstico del mes siguiente y referencias en APA 7                                                                                                                                                                                                                |

Las direcciones de la primera versión (`/grupos`, `/atipicos`, `/modelos`, `/acerca`) redirigen a
las nuevas (`next.config.js`).

## Requisitos e instalación

Node 22 o superior y pnpm 11.

```bash
pnpm install
cp .env.local.example .env.local   # NEXT_PUBLIC_API_URL = URL del backend, sin barra final
pnpm dev                           # http://localhost:3000
```

El backend debe permitir el origen del frontend en `CORS_ALLOWED_ORIGINS`. Al iniciar, el backend
entrena el modelo de pronóstico; en el plan gratuito de Render la primera carga puede tardar y la
interfaz lo avisa.

## Scripts

| Comando                     | Uso                                                                                                                                          |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm dev`                  | Servidor de desarrollo                                                                                                                       |
| `pnpm build` y `pnpm start` | Compilación y servidor de producción                                                                                                         |
| `pnpm lint`                 | ESLint (incluye `jsx-a11y`), sin advertencias permitidas                                                                                     |
| `pnpm typecheck`            | TypeScript estricto                                                                                                                          |
| `pnpm test`                 | Pruebas unitarias con Vitest (formato, series, atípicos por mes, hiperparámetros)                                                            |
| `pnpm e2e`                  | Pruebas de extremo a extremo con Playwright; la API se simula con respuestas reales grabadas en `e2e/fixtures`, así que no requieren backend |

## Estructura

```
app/                 Rutas (App Router)
components/
  panorama/ distritos/ datos/ grupos/ atipicos/ modelos/   Vistas
  graficos/          Serie mensual, barras, líneas y dispersión (Recharts) y dendrograma (SVG)
  layout/ ui/ icons/ Shell, navegación por secciones, componentes base y glifos
hooks/               useDatos (React Query), useServidorDespertando, useActivaVisible
lib/                 Cliente de la API, formato, constantes, estilos de gráficos y referencias
types/api.ts         Contrato del backend
tests/ e2e/          Pruebas
```

## Despliegue en Vercel

1. Importar el repositorio en Vercel (framework Next.js; `vercel.json` fija pnpm 11.5.2).
2. Definir `NEXT_PUBLIC_API_URL` con la URL **https** del backend en Render. Sin ella, o con
   `http://`, la compilación se detiene con un mensaje claro (`next.config.js`).
3. En Render, agregar el dominio de Vercel a `CORS_ALLOWED_ORIGINS` del backend.

## Datos

Las cifras provienen del conjunto de datos _Consumo energético de clientes Enosa [Distriluz - DLZ]_
de la Plataforma Nacional de Datos Abiertos (licencia ODbL), procesado por el backend. La interfaz
solo recibe cifras agregadas por distrito; no maneja datos personales. Los nombres de los distritos
llegan normalizados en mayúsculas y sin tildes; la interfaz solo cambia la caja.

Los límites del mapa (`public/mapa/piura-tumbes.json`, 204 KB) son los límites distritales
referenciales del INEI (2025), tomados de la capa _Distritos_INEI_2025_IDE_2024_ publicada por el
PNUD, y se simplifican conservando los bordes compartidos con
`node scripts/mapa/preparar_mapa.mjs <distritos.geojson>` (usa mapshaper con npx, sin instalarlo).

## Licencia

MIT (`LICENSE`).
