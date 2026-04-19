import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Missing auth" }, 401);

    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) return json({ error: "Invalid session" }, 401);

    const admin = createClient(SUPABASE_URL, SERVICE_KEY);
    const { data: isSuper } = await admin.rpc("has_role", {
      _user_id: userData.user.id,
      _role: "super_admin",
    });
    if (!isSuper) return json({ error: "Forbidden — super admin only" }, 403);

    const body = await req.json();
    const orgId = String(body.org_id ?? "").trim();
    if (!orgId) return json({ error: "org_id required" }, 400);

    const { data: seats, error: seatsErr } = await admin
      .from("mfi_staff_orgs")
      .select("id, user_id, seat_role, created_at")
      .eq("org_id", orgId)
      .order("created_at", { ascending: true });

    if (seatsErr) return json({ error: seatsErr.message }, 400);

    const userIds = (seats ?? []).map((s) => s.user_id);
    if (userIds.length === 0) return json({ ok: true, staff: [] });

    const { data: profiles } = await admin
      .from("profiles")
      .select("id, name, phone")
      .in("id", userIds);
    const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));

    // Fetch emails via auth admin (paged once — small project)
    const { data: list } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    const userMap = new Map((list?.users ?? []).map((u) => [u.id, u]));

    const staff = (seats ?? []).map((s) => {
      const u = userMap.get(s.user_id);
      const p = profileMap.get(s.user_id);
      return {
        seat_id: s.id,
        user_id: s.user_id,
        seat_role: s.seat_role,
        joined_at: s.created_at,
        email: u?.email ?? null,
        name: p?.name ?? (u?.user_metadata as any)?.name ?? null,
        last_sign_in_at: u?.last_sign_in_at ?? null,
      };
    });

    return json({ ok: true, staff });
  } catch (e) {
    console.error("admin-list-org-staff error:", e);
    return json({ error: "internal_error" }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
