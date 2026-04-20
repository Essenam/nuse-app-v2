import { supabase } from '@/integrations/supabase/client';

export type Organization = {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  status: string;
  created_at: string;
  // extended detail fields
  address_street?: string | null;
  address_city?: string | null;
  address_country?: string | null;
  registration_number?: string | null;
  license_number?: string | null;
  staff_count?: number | null;
  client_count_estimate?: number | null;
  website?: string | null;
  description?: string | null;
};

export type StaffSeat = {
  id: string;
  user_id: string;
  org_id: string;
  seat_role: 'owner' | 'officer' | 'viewer';
};

export type OrgStaffMember = {
  seat_id: string;
  user_id: string;
  seat_role: 'owner' | 'officer' | 'viewer';
  joined_at: string;
  email: string | null;
  name: string | null;
  last_sign_in_at: string | null;
};

export type ManagedClient = {
  id: string;
  name: string;
  phone: string;
  created_at: string;
  business_types: string[] | null;
  work_location: string | null;
  mfi_id: string | null;
};

function getEdgeFunctionErrorMessage(error: { message?: string } | null, data: unknown, fallback = 'Request failed') {
  const bodyError = typeof data === 'object' && data !== null && 'error' in data
    ? (data as { error?: unknown }).error
    : null;

  if (typeof bodyError === 'string' && bodyError.trim()) return bodyError;

  const message = error?.message?.trim();
  if (!message) return fallback;

  const jsonStart = message.indexOf('{"error":');
  if (jsonStart >= 0) {
    try {
      const parsed = JSON.parse(message.slice(jsonStart));
      if (typeof parsed.error === 'string' && parsed.error.trim()) return parsed.error;
    } catch {
      // fall through to cleaned message below
    }
  }

  return message.replace(/^Edge function returned \d+: Error,\s*/, '') || fallback;
}

export async function getMyOrg(): Promise<Organization | null> {
  const { data: seat } = await supabase
    .from('mfi_staff_orgs' as any)
    .select('org_id')
    .limit(1)
    .maybeSingle();
  if (!seat) return null;
  const { data: org } = await supabase
    .from('organizations' as any)
    .select('*')
    .eq('id', (seat as any).org_id)
    .maybeSingle();
  return (org as any) ?? null;
}

export async function getMySeat(): Promise<StaffSeat | null> {
  const { data } = await supabase
    .from('mfi_staff_orgs' as any)
    .select('*')
    .limit(1)
    .maybeSingle();
  return (data as any) ?? null;
}

export async function listManagedClients(orgId: string): Promise<ManagedClient[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, name, phone, created_at, business_types, work_location, mfi_id')
    .eq('mfi_id', orgId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as ManagedClient[];
}

export async function listAllOrganizations(): Promise<Organization[]> {
  const { data, error } = await supabase
    .from('organizations' as any)
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as any;
}

export async function createOrganization(input: {
  name: string;
  slug: string;
  contact_email?: string;
  contact_phone?: string;
}): Promise<Organization> {
  const { data, error } = await supabase
    .from('organizations' as any)
    .insert(input)
    .select()
    .single();
  if (error) throw error;
  return data as any;
}

export async function assignClientToOrg(clientId: string, orgId: string | null) {
  const { error } = await supabase
    .from('profiles')
    .update({ mfi_id: orgId } as any)
    .eq('id', clientId);
  if (error) throw error;
}

export async function provisionMfiOwner(input: {
  org_id: string;
  email: string;
  password: string;
  name?: string;
}) {
  const { data, error } = await supabase.functions.invoke('admin-create-mfi-owner', { body: input });
  if (error) throw new Error(getEdgeFunctionErrorMessage(error, data, 'Failed to create owner'));
  if ((data as any)?.error) throw new Error(getEdgeFunctionErrorMessage(null, data, 'Failed to create owner'));
  return data as { ok: true; user_id: string; reused: boolean };
}

export async function updateOrganization(
  org_id: string,
  patch: Partial<Omit<Organization, 'id' | 'slug' | 'created_at'>>,
): Promise<Organization> {
  const { data, error } = await supabase.functions.invoke('admin-update-organization', {
    body: { org_id, ...patch },
  });
  if (error) throw new Error(getEdgeFunctionErrorMessage(error, data, 'Failed to update organization'));
  if ((data as any)?.error) throw new Error(getEdgeFunctionErrorMessage(null, data, 'Failed to update organization'));
  return (data as any).organization as Organization;
}

export async function listOrgStaff(org_id: string): Promise<OrgStaffMember[]> {
  const { data, error } = await supabase.functions.invoke('admin-list-org-staff', {
    body: { org_id },
  });
  if (error) throw new Error(getEdgeFunctionErrorMessage(error, data, 'Failed to load staff'));
  if ((data as any)?.error) throw new Error(getEdgeFunctionErrorMessage(null, data, 'Failed to load staff'));
  return (data as any).staff as OrgStaffMember[];
}

export type LinkResult = 'linked' | 'already_linked_other' | 'already_linked_same' | 'no_profile_found';

export async function linkClientByPhone(orgId: string, phone: string): Promise<LinkResult> {
  const { data, error } = await supabase.rpc('link_client_to_org' as any, { _phone: phone, _org_id: orgId });
  if (error) throw new Error(error.message);
  return (data as LinkResult) ?? 'no_profile_found';
}

export async function unlinkClient(clientId: string): Promise<void> {
  const { error } = await supabase.rpc('unlink_client_from_org' as any, { _client_id: clientId });
  if (error) throw new Error(error.message);
}

export type SelfDeclaredLoan = {
  id: string;
  user_id: string;
  lender_name: string;
  amount: number;
  term_months: number | null;
  monthly_payment: number | null;
  started_on: string | null;
  notes: string | null;
  created_at: string;
};

export async function listSelfDeclaredLoans(userId: string): Promise<SelfDeclaredLoan[]> {
  const { data, error } = await supabase
    .from('self_declared_loans' as any)
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data as any) ?? [];
}

export async function addSelfDeclaredLoan(input: Omit<SelfDeclaredLoan, 'id' | 'created_at'>): Promise<void> {
  const { error } = await supabase.from('self_declared_loans' as any).insert(input as any);
  if (error) throw error;
}

export async function deleteSelfDeclaredLoan(id: string): Promise<void> {
  const { error } = await supabase.from('self_declared_loans' as any).delete().eq('id', id);
  if (error) throw error;
}

export type StaffAction =
  | { action: 'update_name'; user_id: string; name: string }
  | { action: 'update_email'; user_id: string; email: string }
  | { action: 'reset_password'; user_id: string; password: string }
  | { action: 'change_role'; seat_id: string; seat_role: 'owner' | 'officer' | 'viewer' }
  | { action: 'remove_seat'; seat_id: string };

export async function updateMfiStaff(payload: StaffAction) {
  const { data, error } = await supabase.functions.invoke('admin-update-mfi-staff', {
    body: payload,
  });
  if (error) throw new Error(getEdgeFunctionErrorMessage(error, data, 'Failed to update staff member'));
  if ((data as any)?.error) throw new Error(getEdgeFunctionErrorMessage(null, data, 'Failed to update staff member'));
  return data as { ok: true };
}
