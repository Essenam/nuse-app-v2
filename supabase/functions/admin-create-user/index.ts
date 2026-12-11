import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { getCorsHeaders } from '../_shared/cors.ts';
import { generatePin, hashPin, randomAuthPassword } from '../_shared/pin.ts';

function phoneToEmail(phone: string): string {
  const cleaned = phone.replace(/\D/g, "");
  return `${cleaned}@nuse.local`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: getCorsHeaders(req) });
  }

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

    // Validate JWT and resolve caller
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing auth" }), {
        status: 401,
        headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
      });
    }

    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) {
      return new Response(JSON.stringify({ error: "Invalid session" }), {
        status: 401,
        headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
      });
    }

    const admin = createClient(SUPABASE_URL, SERVICE_KEY);

    // Confirm caller is admin
    const { data: isAdmin } = await admin.rpc("has_role", {
      _user_id: userData.user.id,
      _role: "admin",
    });
    const { data: isSuper } = await admin.rpc("has_role", {
      _user_id: userData.user.id,
      _role: "super_admin",
    });
    if (!isAdmin && !isSuper) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const action = body.action as "create" | "reset";

    // Only a super admin may reset or delete an admin or super admin account.
    const guardTarget = async (targetId: string): Promise<Response | null> => {
      if (isSuper) return null;
      const { data: privileged } = await admin
        .from("user_roles")
        .select("role")
        .eq("user_id", targetId)
        .in("role", ["admin", "super_admin"])
        .limit(1);
      if (privileged && privileged.length > 0) {
        return new Response(JSON.stringify({ error: "Forbidden — super admin only" }), {
          status: 403,
          headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
        });
      }
      return null;
    };

    if (action === "create") {
      const name = String(body.name ?? "").trim();
      const phone = String(body.phone ?? "").trim();
      const cleaned = phone.replace(/\D/g, "");

      if (!name) {
        return new Response(JSON.stringify({ error: "Name required" }), {
          status: 400,
          headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
        });
      }
      if (cleaned.length < 8 || cleaned.length > 15) {
        return new Response(
          JSON.stringify({ error: "Phone must be 8–15 digits" }),
          {
            status: 400,
            headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
          },
        );
      }

      const pin = generatePin();
      const email = phoneToEmail(cleaned);

      const { data: created, error: createErr } =
        await admin.auth.admin.createUser({
          email,
          password: randomAuthPassword(),
          email_confirm: true,
          user_metadata: {
            name,
            phone: cleaned,
            must_change_pin: true,
          },
        });
      if (createErr) {
        console.error("admin createUser error:", createErr);
        const msg = createErr.message?.toLowerCase().includes("already")
          ? "A user with this phone already exists"
          : "create_failed";
        return new Response(JSON.stringify({ error: msg }), {
          status: 400,
          headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
        });
      }

      // Store the PIN as a slow salted hash (server-side only)
      if (created.user?.id) {
        const { error: credErr } = await admin.from("pin_credentials").upsert(
          { user_id: created.user.id, pin_hash: await hashPin(pin), failed_attempts: 0, locked_until: null },
          { onConflict: "user_id" },
        );
        if (credErr) {
          console.error("admin pin_credentials error:", credErr);
          return new Response(JSON.stringify({ error: "create_failed" }), {
            status: 400,
            headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
          });
        }
      }

      // Fire-and-forget admin notification email
      try {
        const { data: setting } = await admin
          .from("app_settings")
          .select("value")
          .eq("key", "admin_notify_email")
          .maybeSingle();
        const adminEmail = (setting?.value || "").trim();
        if (adminEmail) {
          await admin.functions.invoke("send-transactional-email", {
            body: {
              templateName: "new-signup-notification",
              recipientEmail: adminEmail,
              idempotencyKey: `new-signup-admin-${created.user?.id}`,
              templateData: {
                name,
                phone: cleaned,
                signedUpAt: new Date().toISOString(),
                language: "admin-created",
              },
            },
          });
        }
      } catch (notifyErr) {
        console.error("admin notify email failed", notifyErr);
      }

      return new Response(
        JSON.stringify({ ok: true, pin, user_id: created.user?.id }),
        { headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } },
      );
    }

    if (action === "reset") {
      const targetUserId = String(body.user_id ?? "");
      if (!targetUserId) {
        return new Response(JSON.stringify({ error: "user_id required" }), {
          status: 400,
          headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
        });
      }

      const denied = await guardTarget(targetUserId);
      if (denied) return denied;

      const pin = generatePin();

      const { error: updErr } = await admin.from("pin_credentials").upsert(
        { user_id: targetUserId, pin_hash: await hashPin(pin), failed_attempts: 0, locked_until: null },
        { onConflict: "user_id" },
      );
      if (updErr) {
        console.error("admin pin reset error:", updErr);
        return new Response(JSON.stringify({ error: "reset_failed" }), {
          status: 400,
          headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
        });
      }

      const { error: profErr } = await admin
        .from("profiles")
        .update({ must_change_pin: true })
        .eq("id", targetUserId);
      if (profErr) {
        console.error("admin profile update error:", profErr);
        return new Response(JSON.stringify({ error: "reset_failed" }), {
          status: 400,
          headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ ok: true, pin }), {
        headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
      });
    }

    if (action === "delete") {
      const targetUserId = String(body.user_id ?? "");
      if (!targetUserId) {
        return new Response(JSON.stringify({ error: "user_id required" }), {
          status: 400,
          headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
        });
      }
      if (targetUserId === userData.user.id) {
        return new Response(JSON.stringify({ error: "Cannot delete your own account" }), {
          status: 400,
          headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
        });
      }

      const deniedDel = await guardTarget(targetUserId);
      if (deniedDel) return deniedDel;

      // Best-effort clean up app data first
      await admin.from("profiles").delete().eq("id", targetUserId);
      await admin.from("user_roles").delete().eq("user_id", targetUserId);

      const { error: delErr } = await admin.auth.admin.deleteUser(targetUserId);
      if (delErr) {
        console.error("admin deleteUser error:", delErr);
        return new Response(JSON.stringify({ error: "delete_failed" }), {
          status: 400,
          headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
      });
    }

    if (action === "rotate_legacy_passwords") {
      if (!isSuper) {
        return new Response(JSON.stringify({ error: "Forbidden — super admin only" }), {
          status: 403,
          headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
        });
      }
      // One-off, idempotent: any borrower profile predating pin_credentials still
      // has the guessable nuse_<pin> Auth password. Replace it with a random value.
      // Only the Auth password field is touched; no app data is read or changed.
      //
      // IMPORTANT: partner/MFI staff, admins and super admins sign in with a real
      // email + password (PartnerLogin) and never get a pin_credentials row, so they
      // must be excluded — rotating their password would lock them out permanently.
      // Two independent guards: skip anyone holding a role, and only rotate accounts
      // whose email is a PIN-login address (<digits>@nuse.local).
      const { data: profiles, error: profErr } = await admin.from("profiles").select("id");
      if (profErr) {
        console.error("rotate: profiles read error", profErr);
        return new Response(JSON.stringify({ error: "rotate_failed" }), {
          status: 400,
          headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
        });
      }
      const { data: creds } = await admin.from("pin_credentials").select("user_id");
      const haveCreds = new Set((creds ?? []).map((c: { user_id: string }) => c.user_id));

      const { data: roleRows, error: roleErr } = await admin.from("user_roles").select("user_id");
      if (roleErr) {
        console.error("rotate: user_roles read error", roleErr);
        return new Response(JSON.stringify({ error: "rotate_failed" }), {
          status: 400,
          headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
        });
      }
      const hasRole = new Set((roleRows ?? []).map((r: { user_id: string }) => r.user_id));

      let rotated = 0;
      let failed = 0;
      let skipped = 0;
      for (const p of profiles ?? []) {
        if (haveCreds.has(p.id) || hasRole.has(p.id)) {
          skipped++;
          continue;
        }
        const { data: userRes, error: getErr } = await admin.auth.admin.getUserById(p.id);
        const email = userRes?.user?.email ?? "";
        if (getErr || !/^\d+@nuse\.local$/.test(email)) {
          skipped++;
          continue;
        }
        const { error } = await admin.auth.admin.updateUserById(p.id, {
          password: randomAuthPassword(),
        });
        if (error) {
          console.error("rotate: updateUserById failed", p.id, error);
          failed++;
        } else {
          rotated++;
        }
      }

      return new Response(JSON.stringify({ ok: true, rotated, failed, skipped }), {
        headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), {
      status: 400,
      headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
    });

  } catch (e) {
    console.error("admin-create-user error:", e);
    return new Response(JSON.stringify({ error: "internal_error" }), {
      status: 500,
      headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
    });
  }
});
