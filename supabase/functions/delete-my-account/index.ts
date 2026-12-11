import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { getCorsHeaders } from '../_shared/cors.ts';

let currentReq: Request | undefined;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...getCorsHeaders(currentReq), "Content-Type": "application/json" },
  });

const PHOTOS = "user-photos";

// Deletes every file under {uid}/ in the photos bucket (avatar/, products/, root).
// A failure is logged and does not stop the account deletion.
async function removeUserPhotos(storage: ReturnType<typeof createClient>['storage'], uid: string) {
  for (const folder of [`${uid}/avatar`, `${uid}/products`, uid]) {
    for (let round = 0; round < 50; round++) {
      const { data, error } = await storage.from(PHOTOS).list(folder, { limit: 1000 });
      if (error) { console.error(`delete-my-account: list ${folder}:`, error.message); break; }
      // Files have an id; sub-folders come back with id null.
      const files = (data ?? []).filter((f: { id: string | null }) => f.id).map((f: { name: string }) => `${folder}/${f.name}`);
      if (!files.length) break;
      const { error: rmErr } = await storage.from(PHOTOS).remove(files);
      if (rmErr) { console.error(`delete-my-account: remove ${folder}:`, rmErr.message); break; }
    }
  }
}

Deno.serve(async (req) => {
  currentReq = req;
  if (req.method === "OPTIONS") return new Response("ok", { headers: getCorsHeaders(req) });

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

    const uid = userData.user.id;
    const admin = createClient(SUPABASE_URL, SERVICE_KEY);

    // Never let staff/partner/admin accounts delete themselves through this path.
    const { data: roles } = await admin.from("user_roles").select("role").eq("user_id", uid);
    if ((roles ?? []).length > 0) {
      return json({ error: "staff_account" }, 403);
    }

    // Private photos (profile picture, products) in the user's own folder.
    await removeUserPhotos(admin.storage, uid);

    // Remove all data owned by this user (children before parents),
    // then the auth account itself.
    for (const table of [
      "debt_repayments",
      "product_sales",
      "savings_contributions",
      "customer_debts",
      "products",
      "savings_goals",
      "insurance_records",
      "learning_assessment_attempts",
      "learning_certificates",
      "inventory_items",
      "pro_goals",
      "transactions",
      "lesson_progress",
      "self_declared_loans",
      "voice_corrections",
      "nuse_scores",
      "loan_deferments",
      "loan_payments",
      "loan_applications",
      "pin_credentials",
    ]) {
      const { error } = await admin.from(table).delete().eq("user_id", uid);
      if (error) console.error(`delete-my-account: ${table}:`, error.message);
    }

    const { error: profErr } = await admin.from("profiles").delete().eq("id", uid);
    if (profErr) console.error("delete-my-account: profiles:", profErr.message);

    const { error: authErr } = await admin.auth.admin.deleteUser(uid);
    if (authErr) {
      console.error("delete-my-account: auth delete failed:", authErr.message);
      return json({ error: "delete_failed" }, 500);
    }

    return json({ ok: true });
  } catch (e) {
    console.error("delete-my-account error:", e);
    return json({ error: "delete_failed" }, 500);
  }
});
