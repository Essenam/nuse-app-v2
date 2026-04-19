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
};

export type StaffSeat = {
  id: string;
  user_id: string;
  org_id: string;
  seat_role: 'owner' | 'officer' | 'viewer';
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
  if (error) throw new Error(error.message);
  if ((data as any)?.error) throw new Error((data as any).error);
  return data as { ok: true; user_id: string; reused: boolean };
}
