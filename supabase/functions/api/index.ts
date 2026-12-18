import { createClient } from "npm:@supabase/supabase-js@2.99.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Max-Age": "86400",
};

const tableByRoute: Record<string, string> = {
  members: "profiles",
  groups: "groups",
  "group-details": "group_details",
  "member-extra": "member_extra",
  contributions: "contributions",
  loans: "loans",
  "loan-payments": "loan_payments",
  meetings: "meetings",
  attendance: "attendance",
  transactions: "transactions",
  dividends: "dividends",
  announcements: "announcements",
  notifications: "notifications",
  "audit-logs": "audit_logs",
};

const sortByRoute: Record<string, [string, boolean]> = {
  members: ["created_at", true],
  groups: ["created_at", true],
  contributions: ["paid_at", false],
  loans: ["applied_at", false],
  "loan-payments": ["paid_at", false],
  meetings: ["meeting_date", false],
  transactions: ["occurred_at", false],
  dividends: ["distributed_at", false],
  announcements: ["created_at", false],
  notifications: ["created_at", false],
  "audit-logs": ["created_at", false],
};

function response(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

function fail(status: number, message: string) {
  return response({ error: message }, status);
}

async function signedUrl(client: any, bucket: string, path: string | null) {
  if (!path || path.includes("://")) return path;
  const { data, error } = await client.storage.from(bucket).createSignedUrl(path, 3600);
  if (error) return null;
  return data.signedUrl;
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const authHeader = request.headers.get("Authorization") || request.headers.get("authorization");
  const publishableKey = request.headers.get("apikey");
  if (!authHeader || !publishableKey) return fail(401, "Ingia kwanza ili kuendelea.");

  const projectUrl = Deno.env.get("SUPABASE_URL");
  if (!projectUrl) return fail(500, "Supabase haijasanidiwa.");

  const client = createClient(projectUrl, publishableKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const token = authHeader.replace(/^Bearer\s+/i, "");
  const { data: authData, error: authError } = await client.auth.getUser(token);
  if (authError || !authData.user) return fail(401, "Kikao kimeisha. Ingia tena.");

  try {
    const url = new URL(request.url);
    const route = url.searchParams.get("route") || "";
    const table = tableByRoute[route];
    const userId = authData.user.id;

    if (request.method === "GET") {
      if (!table) return fail(404, "Taarifa haijapatikana.");
      let query = client.from(table).select("*");
      url.searchParams.forEach((value, key) => {
        if (key !== "route") query = query.eq(key, value);
      });
      const sort = sortByRoute[route];
      if (sort) query = query.order(sort[0], { ascending: sort[1] });
      if (route === "audit-logs") query = query.limit(200);
      const { data, error } = await query;
      if (error) throw error;

      if (route === "members") {
        return response(await Promise.all((data || []).map(async (row: any) => ({
          ...row,
          photo_url: await signedUrl(client, "member-photos", row.photo_url),
        }))));
      }
      if (route === "group-details") {
        return response(await Promise.all((data || []).map(async (row: any) => ({
          ...row,
          constitution_url: await signedUrl(client, "documents", row.constitution_url),
        }))));
      }
      return response(data || []);
    }

    if (request.method === "POST") {
      if (route === "upload-photo" || route === "upload-document") {
        const body = await request.json();
        const { fileName, fileBase64, contentType } = body;
        if (!fileName || !fileBase64) return fail(400, "Taarifa za faili hazijakamilika.");
        const safeName = String(fileName).replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100);
        const bytes = Uint8Array.from(atob(fileBase64), (char) => char.charCodeAt(0));

        if (route === "upload-photo") {
          const memberId = body.memberId || userId;
          const path = memberId + "/" + Date.now() + "-" + safeName;
          const { error: uploadError } = await client.storage.from("member-photos")
            .upload(path, bytes, { contentType: contentType || "image/jpeg", upsert: true });
          if (uploadError) throw uploadError;
          const { error: profileError } = await client.from("profiles")
            .update({ photo_url: path }).eq("id", memberId);
          if (profileError) throw profileError;
          return response({ url: await signedUrl(client, "member-photos", path) });
        }

        const groupId = body.groupId;
        if (!groupId) return fail(400, "groupId inahitajika.");
        const path = groupId + "/" + Date.now() + "-" + safeName;
        const { error: uploadError } = await client.storage.from("documents")
          .upload(path, bytes, { contentType: contentType || "application/pdf", upsert: true });
        if (uploadError) throw uploadError;
        const { data, error } = await client.from("group_details")
          .upsert({ group_id: groupId, constitution_url: path, constitution_name: fileName }, { onConflict: "group_id" })
          .select().single();
        if (error) throw error;
        return response({ url: await signedUrl(client, "documents", path), group_details: data });
      }

      if (!table) return fail(404, "Taarifa haijapatikana.");
      const body = await request.json();

      if (route === "members") {
        const selfSignup = !body.id || body.id === userId;
        if (!selfSignup) {
          const { data, error } = await client.from(table).insert(body).select().single();
          if (error) throw error;
          return response(data, 201);
        }
        const { data: existingProfile, error: existingError } = await client.from(table)
          .select("*").eq("id", userId).maybeSingle();
        if (existingError) throw existingError;
        if (existingProfile) return response(existingProfile);
        const { count, error: countError } = await client.from(table)
          .select("id", { count: "exact", head: true });
        if (countError) throw countError;
        const { data: allProfiles } = await client.from(table).select("membership_no");
        const highest = (allProfiles || []).reduce((max: number, row: any) => {
          const match = String(row.membership_no || "").match(/(\d+)\s*$/);
          return match ? Math.max(max, Number(match[1])) : max;
        }, 0);
        const isFirstUser = !count;
        const { data, error } = await client.from(table).insert({
          ...body,
          id: userId,
          role: isFirstUser ? "admin" : "member",
          membership_no: "NJH-" + String(highest + 1).padStart(4, "0"),
          status: body.status || "active",
          joined_at: body.joined_at || new Date().toISOString(),
        }).select().single();
        if (error) throw error;
        return response(data, 201);
      }

      if (route === "group-details") {
        const { data, error } = await client.from(table).upsert(body, { onConflict: "group_id" }).select().single();
        if (error) throw error;
        return response(data, 201);
      }
      if (route === "member-extra") {
        const { data, error } = await client.from(table).upsert(body, { onConflict: "member_id" }).select().single();
        if (error) throw error;
        return response(data, 201);
      }
      if (route === "attendance") {
        const rows = (Array.isArray(body) ? body : [body]).map((row: any) => ({ ...row }));
        const { data, error } = await client.from(table).upsert(rows, { onConflict: "meeting_id,member_id" }).select();
        if (error) throw error;
        return response(Array.isArray(body) ? data : (data || [])[0] || null, 201);
      }
      if (route === "contributions") {
        const { data, error } = await client.from(table).insert({ ...body, recorded_by: userId }).select().single();
        if (error) throw error;
        const { error: transactionError } = await client.from("transactions").insert({
          group_id: body.group_id,
          type: "income",
          category: "Mchango",
          amount: Number(body.amount),
          description: String(body.fund_type || "Mchango") + " contribution recorded",
          recorded_by: userId,
        });
        if (transactionError) throw transactionError;
        return response(data, 201);
      }
      if (route === "loans") {
        const amount = Number(body.amount);
        const rate = Number(body.interest_rate) || 10;
        const { data, error } = await client.from(table).insert({
          ...body,
          total_repayable: amount + (amount * rate) / 100,
          amount_repaid: 0,
          status: "pending",
          applied_at: body.applied_at || new Date().toISOString(),
        }).select().single();
        if (error) throw error;
        return response(data, 201);
      }
      if (route === "loan-payments") {
        const { data: loan, error: loanError } = await client.from("loans")
          .select("*").eq("id", body.loan_id).single();
        if (loanError) throw loanError;
        const amount = Number(body.amount);
        const { data, error } = await client.from(table)
          .insert({ ...body, recorded_by: userId }).select().single();
        if (error) throw error;
        const repaid = Number(loan.amount_repaid || 0) + amount;
        const { error: updateError } = await client.from("loans").update({
          amount_repaid: repaid,
          status: repaid >= Number(loan.total_repayable) ? "paid" : loan.status,
        }).eq("id", loan.id);
        if (updateError) throw updateError;
        const { error: transactionError } = await client.from("transactions").insert({
          group_id: loan.group_id,
          type: "income",
          category: "Marejesho ya Mkopo",
          amount,
          description: "Loan repayment received",
          recorded_by: userId,
        });
        if (transactionError) throw transactionError;
        return response(data, 201);
      }
      if (route === "announcements") {
        const { data, error } = await client.from(table)
          .insert({ ...body, created_by: userId }).select().single();
        if (error) throw error;
        const { data: members, error: membersError } = await client.from("profiles")
          .select("id").eq("group_id", body.group_id);
        if (membersError) throw membersError;
        if (members?.length) {
          const notifications = members.map((member: { id: string }) => ({
            group_id: body.group_id,
            member_id: member.id,
            title: body.title,
            message: body.message,
            channel: (body.channels || ["push"])[0],
            type: "announcement",
            read: false,
          }));
          const { error: notificationError } = await client.from("notifications").insert(notifications);
          if (notificationError) throw notificationError;
        }
        return response(data, 201);
      }
      if (route === "transactions") {
        const receipt = body.receipt_no || (body.type === "income" ? "RCT-" : "EXP-") + Date.now().toString().slice(-6);
        const { data, error } = await client.from(table)
          .insert({ ...body, recorded_by: userId, receipt_no: receipt }).select().single();
        if (error) throw error;
        return response(data, 201);
      }
      if (route === "meetings") {
        const { data, error } = await client.from(table)
          .insert({ ...body, created_by: userId }).select().single();
        if (error) throw error;
        return response(data, 201);
      }
      if (route === "dividends") {
        const { data, error } = await client.from(table)
          .insert({ ...body, distributed_by: userId }).select().single();
        if (error) throw error;
        return response(data, 201);
      }
      if (route === "audit-logs") {
        const { data, error } = await client.from(table)
          .insert({ ...body, actor_id: userId }).select().single();
        if (error) throw error;
        return response(data, 201);
      }

      const { data, error } = await client.from(table).insert(body).select().single();
      if (error) throw error;
      return response(data, 201);
    }

    if (request.method === "PUT") {
      if (!table) return fail(404, "Taarifa haijapatikana.");
      const body = await request.json();
      if (!body?.id) return fail(400, "ID inahitajika.");
      const update = { ...body };
      delete update.id;

      if (route === "loans" && update.status === "active") {
        const { data: current } = await client.from("loans").select("approved_at,term_months").eq("id", body.id).single();
        if (current && !current.approved_at) {
          const approvedAt = new Date();
          const dueDate = new Date(approvedAt);
          dueDate.setMonth(dueDate.getMonth() + (Number(current.term_months) || 3));
          update.approved_at = approvedAt.toISOString();
          update.approved_by = userId;
          update.due_date = dueDate.toISOString();
        }
      }

      const { data, error } = await client.from(table).update(update).eq("id", body.id).select().single();
      if (error) throw error;
      return response(data);
    }

    if (request.method === "DELETE") {
      if (!table) return fail(404, "Taarifa haijapatikana.");
      const body = await request.json();
      const field = route === "member-extra" ? "member_id" : "id";
      if (!body?.[field]) return fail(400, "ID inahitajika.");
      const { error } = await client.from(table).delete().eq(field, body[field]);
      if (error) throw error;
      return response({ ok: true });
    }

    return fail(405, "Njia hii ya ombi haitumiki.");
  } catch (error) {
    console.error("Njaro API error:", error);
    const code = (error as { code?: string }).code;
    const status = code === "42501" ? 403 : code === "23505" ? 409 : code === "22P02" ? 400 : 400;
    return fail(status, status === 403 ? "Huna ruhusa ya kufanya mabadiliko haya." : "Ombi halikukamilika. Hakiki taarifa ulizoingiza.");
  }
});
