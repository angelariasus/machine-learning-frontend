# Pulso: consumo eléctrico residencial por distrito (ODS 7)

Frontend en **Next.js 15 + React 19** del proyecto de aprendizaje automático de Sistemas Inteligentes
(UNMSM, Grupo 6). Muestra el pronóstico del consumo eléctrico medio de los hogares (tarifa BT5B) de
cada distrito de Piura y Tumbes, los grupos de distritos de **k-means**, los meses atípicos de
**DBSCAN** y la comparación de los modelos supervisados, con los datos abiertos de ENOSA.

Todo el cálculo vive en el backend
([machine-learning-backend](https://github.com/engiegarcia/machine-learning-backend)); esta interfaz
consume su API REST.

## Vistas

| Ruta         | Contenido                                                                                                                                                                                                                                                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/` Panorama | Cifras del conjunto de datos y del modelo adoptado; serie regional real frente al pronóstico de 2026; pasos del filtrado; mayores alzas y bajas pronosticadas para el mes siguiente                                                                                                                                                                                       |
| `/distritos` | Búsqueda y filtro por grupo; para cada distrito, serie mensual con los meses atípicos, prueba temporal 2026 frente al ingenuo y pronóstico del mes siguiente con días facturados ajustables (`/distritos?ubigeo=200101`)                                                                                                                                                  |
| `/grupos`    | k-means: codo, silueta, perfil mensual de cada grupo, distritos en el plano de componentes principales (PCA), contraste con el agrupamiento jerárquico (dendrograma y coincidencias) y sus distritos                                                                                                                                                                      |
| `/atipicos`  | DBSCAN: parámetros, curva k-distancia, nube de distrito-meses con el ruido resaltado, atípicos por mes y tabla de distrito-meses marcados como ruido                                                                                                                                                                                                                      |
| `/modelos`   | MAE de los once modelos de regresión y los ingenuos en las corridas 1 y 2 (prueba 2026); métricas, hiperparámetros y validación cruzada de cada corrida y esquema; gradiente descendiente frente a la ecuación normal; bootstrap del modelo adoptado (SVR) frente a los demás; consumo real frente a pronosticado; importancia por permutación; error por grupo y por mes |
| `/acerca`    | Problema, datos y privacidad, algoritmos con su respaldo y referencias en APA 7                                                                                                                                                                                                                                                                                           |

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
  panorama/ distritos/ grupos/ atipicos/ modelos/   Vistas
  graficos/          Serie mensual, barras, líneas y dispersión (Recharts) y dendrograma (SVG)
  layout/ ui/ icons/ Shell, componentes base y glifos
hooks/               useDatos (React Query), useServidorDespertando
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

## Licencia

MIT (`LICENSE`).
