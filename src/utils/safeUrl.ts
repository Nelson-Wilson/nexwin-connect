/**
 * Normaliza um link introduzido pelo proprietário da loja.
 *
 * Devolve apenas URLs `http:`/`https:` — nunca `javascript:`, `data:` ou
 * outras schemes capazes de executar código no browser do visitante.
 * Valores sem scheme (ex.: `example.com`) são assumidos como `https://`.
 */
export function toSafeHttpUrl(value?: string | null): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;

  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed);
  const candidate = hasScheme ? trimmed : `https://${trimmed}`;

  try {
    const url = new URL(candidate);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}
