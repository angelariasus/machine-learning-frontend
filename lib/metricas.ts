/** Métricas de regresión en kWh, las mismas que calcula el backend con scikit-learn. */
export function metricas(real: number[], pred: number[]) {
  const n = real.length;
  if (n === 0 || pred.length !== n) return { MAE: NaN, RMSE: NaN, R2: NaN };
  let abs = 0;
  let cuad = 0;
  let suma = 0;
  for (let i = 0; i < n; i++) {
    const e = pred[i] - real[i];
    abs += Math.abs(e);
    cuad += e * e;
    suma += real[i];
  }
  const media = suma / n;
  let total = 0;
  for (const y of real) total += (y - media) ** 2;
  return { MAE: abs / n, RMSE: Math.sqrt(cuad / n), R2: 1 - cuad / total };
}

/** MAE por grupo de filas (p. ej. por mes o por grupo k-means), con las claves ordenadas. */
export function maePor<T>(
  filas: T[],
  real: (f: T) => number,
  pred: number[],
  clave: (f: T) => string,
) {
  const acum = new Map<string, { suma: number; n: number }>();
  filas.forEach((f, i) => {
    const k = clave(f);
    const a = acum.get(k) ?? { suma: 0, n: 0 };
    a.suma += Math.abs(pred[i] - real(f));
    a.n += 1;
    acum.set(k, a);
  });
  return Object.fromEntries(
    [...acum.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, v.suma / v.n]),
  );
}
