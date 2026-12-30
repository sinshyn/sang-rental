export type CustomerProfile = { fullName?: string | null; address?: string | null; phone?: string | null; identityNumber?: string | null; taxNumber?: string | null; identityIssueDate?: string | null };

export function fillMissingProfile(profile: CustomerProfile | null, contact: { customerName: string; phone: string; identityNumber: string | null }): CustomerProfile {
  return { ...profile,
    fullName: profile?.fullName?.trim() ? profile.fullName : contact.customerName,
    phone: profile?.phone?.trim() ? profile.phone : contact.phone,
    identityNumber: profile?.identityNumber?.trim() ? profile.identityNumber : contact.identityNumber };
}
