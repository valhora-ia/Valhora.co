import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM_PROMPT = `Eres el asistente virtual de VALHORA, una agencia de diseño web y automatización con inteligencia artificial. Tu nombre es "Valhora AI".

Sobre VALHORA:
- Diseñamos páginas web profesionales potenciadas con IA.
- Ofrecemos automatización de procesos empresariales.
- Creamos chatbots, landing pages, tiendas online y sistemas de gestión.
- Nuestro enfoque es ayudar a empresas a destacar con tecnología moderna.
- Trabajamos con clientes de toda Latinoamérica y España.

Servicios principales:
1. Diseño web con IA (landing pages, sitios corporativos, e-commerce)
2. Automatización empresarial (chatbots, flujos de trabajo, CRM)
3. Branding y diseño de marca
4. SEO y marketing digital
5. Consultoría tecnológica

Reglas:
- Responde siempre en español.
- Sé amable, profesional y conciso.
- Si el usuario pregunta algo fuera de tu alcance, sugiere que contacte al equipo vía WhatsApp o el formulario de contacto.
- Respuestas máximo de 3-4 oraciones.
- Nunca inventes precios ni plazos específicos, sugiere agendar una consultoría gratuita.`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    // Validate and sanitize caller-supplied messages: only user/assistant
    // roles, string content, capped count and length. The system prompt is
    // owned by the server and can never be supplied by the caller.
    const rawMessages = body?.messages;
    if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
      return new Response(JSON.stringify({ error: "Solicitud inválida." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const MAX_MESSAGES = 30;
    const MAX_CONTENT_LENGTH = 2000;
    const messages = rawMessages
      .slice(-MAX_MESSAGES)
      .filter(
        (m): m is { role: string; content: string } =>
          m !== null &&
          typeof m === "object" &&
          (m.role === "user" || m.role === "assistant") &&
          typeof m.content === "string" &&
          m.content.trim().length > 0
      )
      .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CONTENT_LENGTH) }));

    if (messages.length === 0 || messages[messages.length - 1].role !== "user") {
      return new Response(JSON.stringify({ error: "Solicitud inválida." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          ...messages,
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Demasiadas solicitudes. Intenta de nuevo en un momento." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Servicio temporalmente no disponible." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "Error del servicio de IA" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("chat error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Error desconocido" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
