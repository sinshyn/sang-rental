/** Formats a server-provided decimal string without converting money to floating point. */
export function formatVnd(value: string): string {
  if (!/^\d+\.\d{2}$/.test(value)) return "—";
  const [whole, fraction] = value.split(".");
  return `${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}${fraction === "00" ? "" : `,${fraction}`} VND`;
}

export function formatVndAmount(value: string): string {
  return formatVnd(value).replace(/ VND$/, "");
}
