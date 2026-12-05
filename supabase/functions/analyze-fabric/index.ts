// Supabase Edge Function: analiza la foto de una tela con Claude.
// La clave ANTHROPIC_API_KEY vive solo en el servidor (supabase secrets set).
import Anthropic from "npm:@anthropic-ai/sdk";
import { createClient } from "npm:@supabase/supabase-js@2";

const client = new Anthropic(); // lee ANTHROPIC_API_KEY del entorno

/**
 * Solo una modista con sesión viva puede usar esta función.
 * verify_jwt por sí solo también acepta la clave pública (anon) de la app,
 * con la que cualquiera podría gastar el saldo de Claude.
 */
async function authorizedSeamstress(req: Request): Promise<boolean> {
  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.replace(/^Bearer\s+/i, "");
  if (!token) return false;

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } }, auth: { persistSession: false } },
  );

  // 1. El token es de un usuario real y su sesión no fue cerrada.
  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  const userId = userData?.user?.id;
  if (userError || !userId) return false;

  // 2. La sesión no venció (misma regla de 14 días que la base de datos).
  const { data: sessionOk, error: sessionError } = await supabase.rpc("current_session_valid");
  if (sessionError || sessionOk !== true) return false;

  // 3. Es una cuenta de modista.
  const { data: modista, error: modistaError } = await supabase
    .from("modistas")
    .select("id")
    .eq("user_id", userId)
    .maybeSingle();
  return !modistaError && !!modista;
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_BASE64_CHARS = 6_500_000; // ~5 MB de imagen, el límite de la API

const fabricSchema = {
  type: "object",
  properties: {
    type: { type: "string", description: "Nombre común de la tela, p. ej. Algodón, Lino, Seda, Denim" },
    composition: { type: "string", description: "Composición probable, p. ej. '100% algodón' o '65% poliéster, 35% algodón'" },
    texture: { type: "string", description: "Descripción breve de la textura y el tejido" },
    uses: { type: "string", description: "Prendas o usos recomendados" },
    care: { type: "string", description: "Instrucciones de cuidado: lavado, secado, planchado" },
    sewingTips: { type: "string", description: "Consejos para cortar y coser esta tela" },
    confidence: { type: "number", description: "Confianza de 0 a 1 en la identificación" },
    isFabric: { type: "boolean", description: "false si la foto no muestra una tela" },
  },
  required: ["type", "composition", "texture", "uses", "care", "sewingTips", "confidence", "isFabric"],
  additionalProperties: false,
};

const SYSTEM = `Eres un experto textil que ayuda a modistas en Latinoamérica.
Analiza la foto de una tela y responde en español, de forma breve y práctica.
Una foto no permite saber la composición con certeza: indica la más probable y refleja la duda en "confidence".
Si la imagen no muestra una tela, pon isFabric en false, confidence en 0 y explica en "type" qué se ve.`;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);

  try {
    if (!(await authorizedSeamstress(req))) {
      return json({ error: "Inicia sesión de nuevo para usar esta función" }, 401);
    }
  } catch (error) {
    console.error("auth check failed", error);
    return json({ error: "Inicia sesión de nuevo para usar esta función" }, 401);
  }

  if (!Deno.env.get("ANTHROPIC_API_KEY")) {
    // El detalle queda en los registros del servidor, no en la app.
    console.error("ANTHROPIC_API_KEY no está configurada");
    return json({ error: "El servicio no está disponible en este momento" }, 503);
  }

  let imageBase64: string, mediaType: string;
  try {
    ({ imageBase64, mediaType = "image/jpeg" } = await req.json());
  } catch {
    return json({ error: "Cuerpo JSON inválido" }, 400);
  }
  if (!imageBase64 || typeof imageBase64 !== "string") return json({ error: "Falta la imagen" }, 400);
  if (!ALLOWED_TYPES.includes(mediaType)) return json({ error: "Formato de imagen no soportado" }, 400);
  if (imageBase64.length > MAX_BASE64_CHARS) return json({ error: "La imagen es demasiado grande" }, 413);

  try {
    const response = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 4000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: {
        effort: "low",
        format: { type: "json_schema", schema: fabricSchema },
      },
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: mediaType, data: imageBase64 } },
            { type: "text", text: "Identifica esta tela." },
          ],
        },
      ],
    } as any);

    if (response.stop_reason === "refusal") {
      return json({ error: "No se pudo analizar esta imagen" }, 422);
    }
    const textBlock = response.content.find((b: any) => b.type === "text") as any;
    if (!textBlock) return json({ error: "No se pudo analizar esta imagen" }, 502);

    const result = JSON.parse(textBlock.text);
    return json({ ...result, analyzedAt: new Date().toISOString() });
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) {
      return json({ error: "Demasiadas solicitudes, intenta en un momento" }, 429);
    }
    if (error instanceof Anthropic.APIError) {
      console.error("Anthropic API error", error.status, error.message);
      return json({ error: "El servicio no está disponible en este momento" }, 502);
    }
    console.error(error);
    return json({ error: "Algo salió mal. Intenta de nuevo." }, 500);
  }
});
