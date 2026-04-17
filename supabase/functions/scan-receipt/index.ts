import { corsHeaders } from "https://esm.sh/@supabase/supabase-js@2.95.0/cors";

interface CategoryRef {
  id: string;
  label: string;
}

interface RequestBody {
  imageBase64: string; // data URL or raw base64
  type: "income" | "expense";
  categories: CategoryRef[];
  language?: string;
}

const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: "AI not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = (await req.json()) as RequestBody;
    const { imageBase64, type, categories = [], language = "en" } = body;

    if (!imageBase64 || typeof imageBase64 !== "string") {
      return new Response(JSON.stringify({ error: "imageBase64 required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const dataUrl = imageBase64.startsWith("data:")
      ? imageBase64
      : `data:image/jpeg;base64,${imageBase64}`;

    const categoryList = categories
      .map((c) => `- ${c.id}: ${c.label}`)
      .join("\n");

    const systemPrompt =
      "You extract data from a receipt or transaction photo for a small West African business tracker. " +
      "Currency is CFA (XOF). Amounts may be handwritten. Always return your best estimate. " +
      `The transaction type is "${type}". ` +
      "Pick the closest matching category id from the provided list, or null if none fit. " +
      "Never invent a category id that is not in the list. " +
      `Respond in language: ${language}.`;

    const userText =
      `Available categories (id: label):\n${categoryList || "(none)"}\n\n` +
      "Read the photo and extract: amount (number, CFA), short description (max 60 chars), " +
      "suggested_category_id (one of the ids above or null), and confidence.";

    const aiRes = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            { role: "system", content: systemPrompt },
            {
              role: "user",
              content: [
                { type: "text", text: userText },
                { type: "image_url", image_url: { url: dataUrl } },
              ],
            },
          ],
          tools: [
            {
              type: "function",
              function: {
                name: "extract_receipt",
                description: "Return the extracted receipt data.",
                parameters: {
                  type: "object",
                  properties: {
                    amount: {
                      type: "number",
                      description: "Amount in CFA, integer if possible.",
                    },
                    description: {
                      type: "string",
                      description: "Short description, max 60 chars.",
                    },
                    suggested_category_id: {
                      type: ["string", "null"],
                      description:
                        "One of the provided category ids, or null if no good match.",
                    },
                    confidence: {
                      type: "string",
                      enum: ["low", "medium", "high"],
                    },
                  },
                  required: [
                    "amount",
                    "description",
                    "suggested_category_id",
                    "confidence",
                  ],
                  additionalProperties: false,
                },
              },
            },
          ],
          tool_choice: {
            type: "function",
            function: { name: "extract_receipt" },
          },
        }),
      },
    );

    if (!aiRes.ok) {
      if (aiRes.status === 429) {
        return new Response(
          JSON.stringify({ error: "rate_limited" }),
          {
            status: 429,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          },
        );
      }
      if (aiRes.status === 402) {
        return new Response(
          JSON.stringify({ error: "credits_exhausted" }),
          {
            status: 402,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          },
        );
      }
      const errText = await aiRes.text();
      console.error("AI gateway error:", aiRes.status, errText);
      return new Response(
        JSON.stringify({ error: "ai_error" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const aiJson = await aiRes.json();
    const toolCall = aiJson?.choices?.[0]?.message?.tool_calls?.[0];
    const args = toolCall?.function?.arguments;

    if (!args) {
      console.error("No tool call in AI response", JSON.stringify(aiJson));
      return new Response(JSON.stringify({ error: "no_extraction" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const parsed = typeof args === "string" ? JSON.parse(args) : args;

    // Sanitize category id
    const validIds = new Set(categories.map((c) => c.id));
    const suggested =
      parsed.suggested_category_id &&
      validIds.has(parsed.suggested_category_id)
        ? parsed.suggested_category_id
        : null;

    return new Response(
      JSON.stringify({
        amount: Number(parsed.amount) || 0,
        description: String(parsed.description || "").slice(0, 60),
        suggested_category_id: suggested,
        confidence: parsed.confidence || "medium",
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    console.error("scan-receipt error:", e);
    return new Response(
      JSON.stringify({
        error: e instanceof Error ? e.message : "unknown",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
