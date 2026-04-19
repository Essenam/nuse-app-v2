import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const TEXT_FIELDS = [
  "name",
  "contact_email",
  "contact_phone",
  "address_street",
  "address_city",
  "address_country",
  "registration_number",
  "license_number",
  "website",
  "description",
  "status",
] as const;

const INT_FIELDS = ["staff_count", "client_count_estimate"] as const;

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

    const updates: Record<string, unknown> = {};
    for (const k of TEXT_FIELDS) {
      if (k in body) {
        const v = body[k];
        updates[k] = v === null || v === "" ? null : String(v).trim().slice(0, 1000);
      }
    }
    for (const k of INT_FIELDS) {
      if (k in body) {
        const v = body[k];
        if (v === null || v === "") {
          updates[k] = null;
        } else {
          const n = Number(v);
          if (!Number.isFinite(n) || n < 0 || n > 10_000_000) {
            return json({ error: `Invalid ${k}` }, 400);
          }
          updates[k] = Math.floor(n);
        }
      }
    }

    if (updates.name === "" || updates.name === null) {
      return json({ error: "Name cannot be empty" }, 400);
    }

    if (Object.keys(updates).length === 0) {
      return json({ error: "No fields to update" }, 400);
    }

    updates.updated_at = new Date().toISOString();

    const { data, error } = await admin
      .from("organizations")
      .update(updates)
      .eq("id", orgId)
      .select()
      .single();

    if (error) {
      console.error("update org error:", error);
      return json({ error: error.message }, 400);
    }

    return json({ ok: true, organization: data });
  } catch (e) {
    console.error("admin-update-organization error:", e);
    return json({ error: "internal_error" }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
