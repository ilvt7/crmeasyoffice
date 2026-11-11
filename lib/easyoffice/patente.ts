export function normalizarPatente(value: string) {
  return value.replace(/[\s.-]/g, "").toUpperCase();
}

/** Patente chilena de 5 o 6 caracteres: dos a cuatro letras y luego dos a cuatro números. */
export function patenteValida(value: string) {
  const patente = normalizarPatente(value);
  return patente.length >= 5 && patente.length <= 6 && /^[A-Z]{2,4}\d{2,4}$/.test(patente);
}
