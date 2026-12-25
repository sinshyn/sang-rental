type VoucherGroup = { code: string; groupName: string; eligibilityKind?: string | null };

export function toggleVoucher(selected: string[], option: VoucherGroup, options: VoucherGroup[]): string[] {
  const sameGroup = new Set(options.filter(item => item.groupName.toLowerCase() === option.groupName.toLowerCase()
    || (option.eligibilityKind && item.eligibilityKind === option.eligibilityKind)).map(item => item.code));
  const next = selected.filter(code => !sameGroup.has(code));
  if (!selected.includes(option.code)) next.push(option.code);
  return next;
}
