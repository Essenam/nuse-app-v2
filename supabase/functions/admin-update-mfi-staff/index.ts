import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type Action =
  | { action: "update_name"; user_id: string; name: string }
  | { action: "update_email"; user_id: string; email: string }
  | { action: "reset_password"; user_id: string; password: string }
  | { action: "change_role"; seat_id: string; seat_role: "owner" | "officer" | "viewer" }
  | { action: "remove_seat"; seat_id: string };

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

    const body = (await req.json()) as Action;

    switch (body.action) {
      case "update_name": {
        const name = String(body.name ?? "").trim().slice(0, 200);
        if (!name) return json({ error: "Name required" }, 400);
        const { error: aErr } = await admin.auth.admin.updateUserById(body.user_id, {
          user_metadata: { name },
        });
        if (aErr) return json({ error: aErr.message }, 400);
        await admin.from("profiles").update({ name }).eq("id", body.user_id);
        return json({ ok: true });
      }

      case "update_email": {
        const email = String(body.email ?? "").trim().toLowerCase();
        if (!email.includes("@")) return json({ error: "Invalid email" }, 400);
        const { error } = await admin.auth.admin.updateUserById(body.user_id, {
          email,
          email_confirm: true,
        });
        if (error) return json({ error: error.message }, 400);
        return json({ ok: true });
      }

      case "reset_password": {
        const password = String(body.password ?? "");
        if (password.length < 8) return json({ error: "Password must be at least 8 characters" }, 400);
        const { error } = await admin.auth.admin.updateUserById(body.user_id, { password });
        if (error) return json({ error: error.message }, 400);
        return json({ ok: true });
      }

      case "change_role": {
        const role = body.seat_role;
        if (!["owner", "officer", "viewer"].includes(role)) {
          return json({ error: "Invalid seat role" }, 400);
        }
        const { error } = await admin
          .from("mfi_staff_orgs")
          .update({ seat_role: role })
          .eq("id", body.seat_id);
        if (error) return json({ error: error.message }, 400);
        return json({ ok: true });
      }

      case "remove_seat": {
        // Look up the seat to find user_id and org_id
        const { data: seat, error: sErr } = await admin
          .from("mfi_staff_orgs")
          .select("id, user_id, org_id")
          .eq("id", body.seat_id)
          .maybeSingle();
        if (sErr || !seat) return json({ error: "Seat not found" }, 404);

        const { error: delErr } = await admin
          .from("mfi_staff_orgs")
          .delete()
          .eq("id", body.seat_id);
        if (delErr) return json({ error: delErr.message }, 400);

        // If user has no remaining seats, revoke mfi_staff role
        const { data: remaining } = await admin
          .from("mfi_staff_orgs")
          .select("id")
          .eq("user_id", seat.user_id)
          .limit(1);
        if (!remaining || remaining.length === 0) {
          await admin
            .from("user_roles")
            .delete()
            .eq("user_id", seat.user_id)
            .eq("role", "mfi_staff");
        }
        return json({ ok: true });
      }

      default:
        return json({ error: "Unknown action" }, 400);
    }
  } catch (e) {
    console.error("admin-update-mfi-staff error:", e);
    return json({ error: "internal_error" }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
