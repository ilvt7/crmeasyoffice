export function normalizeRut(value: string) {
  return value.replace(/[.\s-]/g, "").toUpperCase();
}

function partesRut(value: string) {
  const match = normalizeRut(value).match(/^(\d{7,8})([\dK])$/);
  if (!match) return null;
  return { cuerpo: match[1], dv: match[2] };
}

function dvEsperado(cuerpo: string) {
  let sum = 0;
  let mul = 2;
  for (let i = cuerpo.length - 1; i >= 0; i--) {
    sum += Number(cuerpo[i]) * mul;
    mul = mul === 7 ? 2 : mul + 1;
  }
  const res = 11 - (sum % 11);
  if (res === 11) return "0";
  if (res === 10) return "K";
  return String(res);
}

export function isValidRut(value: string) {
  const partes = partesRut(value);
  if (!partes) return false;
  return partes.dv === dvEsperado(partes.cuerpo);
}

export function formatRut(value: string) {
  const partes = partesRut(value);
  if (!partes || partes.dv !== dvEsperado(partes.cuerpo)) return value.trim();
  const cuerpo = partes.cuerpo.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${cuerpo}-${partes.dv}`;
}

export function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}
