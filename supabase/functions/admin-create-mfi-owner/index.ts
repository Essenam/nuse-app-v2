import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { getCorsHeaders } from '../_shared/cors.ts';

let currentReq: Request | undefined;


Deno.serve(async (req) => {
  currentReq = req;
  if (req.method === "OPTIONS") return new Response(null, { headers: getCorsHeaders(req) });

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return json({ error: "Missing auth" }, 401);
    }

    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) return json({ error: "Invalid session" }, 401);

    const admin = createClient(SUPABASE_URL, SERVICE_KEY);

    // Only super admins can provision MFI owners
    const { data: isSuper } = await admin.rpc("has_role", {
      _user_id: userData.user.id,
      _role: "super_admin",
    });
    if (!isSuper) return json({ error: "Forbidden — super admin only" }, 403);

    const body = await req.json();
    const orgId = String(body.org_id ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const name = String(body.name ?? "").trim() || "MFI Owner";

    if (!orgId) return json({ error: "org_id required" }, 400);
    if (!email || !email.includes("@")) return json({ error: "Valid email required" }, 400);
    if (password.length < 8) return json({ error: "Password must be at least 8 characters" }, 400);

    // Verify org exists
    const { data: org, error: orgErr } = await admin
      .from("organizations")
      .select("id, name")
      .eq("id", orgId)
      .maybeSingle();
    if (orgErr || !org) return json({ error: "Organization not found" }, 404);

    // Try to find existing user by email; otherwise create
    let userId: string | null = null;

    // Look up via listUsers (paged) — small project, page 1 is fine for now
    const { data: list } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
    const existing = list?.users?.find((u) => u.email?.toLowerCase() === email);

    if (existing) {
      // Never hand owner access to an account whose email was not confirmed by its owner,
      // or to a borrower/admin account: only reuse an existing partner-style account.
      if (!existing.email_confirmed_at || existing.user_metadata?.mfi_owner !== true && !existing.user_metadata?.mfi_staff) {
        return json({ error: "email_in_use" }, 409);
      }
      userId = existing.id;
    } else {
      const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { name, mfi_owner: true },
      });
      if (createErr || !created.user) {
        console.error("createUser error:", createErr);
        return json({ error: "create_failed" }, 400);
      }
      userId = created.user.id;
    }

    if (!userId) return json({ error: "user_id missing" }, 500);

    // Grant mfi_staff role (idempotent — ignore unique violation)
    const { error: roleErr } = await admin
      .from("user_roles")
      .insert({ user_id: userId, role: "mfi_staff" });
    if (roleErr && !roleErr.message?.includes("duplicate")) {
      console.error("role insert error:", roleErr);
    }

    // Mark profile as onboarding_complete — staff don't go through the borrower onboarding flow.
    // Also link mfi_id so RLS / partner views resolve correctly.
    const { error: profileErr } = await admin
      .from("profiles")
      .update({ onboarding_complete: true })
      .eq("id", userId);
    if (profileErr) {
      console.error("profile update error:", profileErr);
    }

    // Create seat as owner (idempotent)
    const { data: existingSeat } = await admin
      .from("mfi_staff_orgs")
      .select("id, seat_role")
      .eq("user_id", userId)
      .eq("org_id", orgId)
      .maybeSingle();

    if (existingSeat) {
      if (existingSeat.seat_role !== "owner") {
        await admin
          .from("mfi_staff_orgs")
          .update({ seat_role: "owner" })
          .eq("id", existingSeat.id);
      }
    } else {
      const { error: seatErr } = await admin
        .from("mfi_staff_orgs")
        .insert({ user_id: userId, org_id: orgId, seat_role: "owner" });
      if (seatErr) {
        console.error("seat insert error:", seatErr);
        return json({ error: "seat_assign_failed" }, 400);
      }
    }

    return json({ ok: true, user_id: userId, reused: !!existing });
  } catch (e) {
    console.error("admin-create-mfi-owner error:", e);
    return json({ error: "internal_error" }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...getCorsHeaders(currentReq), "Content-Type": "application/json" },
  });
}
