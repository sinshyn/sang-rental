type VoucherGroup = { code: string; groupName: string; eligibilityKind?: string | null };

export function voucherDiscountLines(dailyRate: string, days: number, discountAmount: string, codes: string[], options: { code: string; percent: number }[]): { code: string; amount: string }[] | null {
  const decimal = (value: string): [bigint, bigint] | null => {
    if (!/^\d+(?:\.\d+)?$/.test(value)) return null;
    const [whole, fraction = ""] = value.split(".");
    return [BigInt(whole + fraction), BigInt(10) ** BigInt(fraction.length)];
  };
  const rate = decimal(dailyRate), duration = decimal(String(days)), expected = decimal(discountAmount);
  if (!rate || !duration || !expected || expected[1] !== BigInt(100)) return null;
  const numerator = rate[0] * duration[0] * BigInt(100);
  const denominator = rate[1] * duration[1];
  const round = (n: bigint, d: bigint) => (n * BigInt(2) + d) / (BigInt(2) * d);
  const rental = round(numerator, denominator);
  let percentage = BigInt(0), previous = BigInt(0);
  const lines: { code: string; amount: string }[] = [];
  for (const code of codes) {
    const option = options.find(item => item.code === code);
    const percent = option && decimal(String(option.percent));
    if (!percent || BigInt(100) % percent[1] !== BigInt(0)) return null;
    percentage = percentage + percent[0] * (BigInt(100) / percent[1]);
    if (percentage > BigInt(10000)) percentage = BigInt(10000);
    const current = rental - round(numerator * (BigInt(10000) - percentage), denominator * BigInt(10000));
    const amount = current - previous;
    lines.push({ code, amount: `${amount / BigInt(100)}.${String(amount % BigInt(100)).padStart(2, "0")}` });
    previous = current;
  }
  return previous === expected[0] ? lines : null;
}

export function eligibleVouchersFirst<T extends { eligible: boolean }>(options: T[]): T[] {
  return [...options.filter(option => option.eligible), ...options.filter(option => !option.eligible)];
}

export function toggleVoucher(selected: string[], option: VoucherGroup, options: VoucherGroup[]): string[] {
  const sameGroup = new Set(options.filter(item => item.groupName.toLowerCase() === option.groupName.toLowerCase()
    || (option.eligibilityKind && item.eligibilityKind === option.eligibilityKind)).map(item => item.code));
  const next = selected.filter(code => !sameGroup.has(code));
  if (!selected.includes(option.code)) next.push(option.code);
  return next;
}

export function restoreEligibleVouchers(codes: string[], options: (VoucherGroup & { eligible: boolean })[]) {
  const accepted: string[] = [];
  const rejected: string[] = [];
  const groups = new Set<string>();
  const kinds = new Set<string>();
  for (const raw of codes) {
    const code = raw.trim().toUpperCase();
    const option = options.find(item => item.code.toUpperCase() === code);
    const group = option?.groupName.toLowerCase();
    const kind = option?.eligibilityKind?.toLowerCase();
    if (!code || accepted.includes(code) || !option?.eligible || !group || groups.has(group) || (kind && kinds.has(kind))) {
      if (code) rejected.push(code);
      continue;
    }
    accepted.push(option.code);
    groups.add(group);
    if (kind) kinds.add(kind);
  }
  return { accepted, rejected };
}
