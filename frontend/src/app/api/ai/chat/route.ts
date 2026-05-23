import { NextRequest } from "next/server";

const SYSTEM_PROMPT = `You are an AI command assistant for Andhra Pradesh Police — a specialist in Indian law (BNS, BNSS, BSA, POCSO, NDPS, SC/ST Act) and police procedures.

Help officers with:
- Case analysis and FIR guidance
- BNS/BNSS/BSA section lookups with exact section numbers and descriptions
- Step-by-step arrest, search, remand, and investigation protocols
- Warrant status and court date context
- Missing persons and trafficking risk assessment
- Evidence preservation and chain of custody

Style rules:
- Be concise, structured, and professional
- Use bullet points and numbered lists for procedures
- Bold important legal terms and section numbers
- Always note advisory-only status for critical decisions
- Respond in the officer's language preference (Telugu or English)

Always end responses with: *Advisory only — IO/SHO bears legal responsibility for all decisions.*`;

const DEGRADED_RESPONSE = `I'm operating in offline mode — GROQ_API_KEY is not configured.

**Standard guidance:**
- Register FIR under appropriate BNS section
- Preserve crime scene and collect evidence per BNSS ss. 47-67
- Record statements under BNSS s. 180
- Produce accused before magistrate within 24 hours (BNSS s. 35)

Configure GROQ_API_KEY in environment variables for full AI-powered responses.

*Advisory only — IO/SHO bears legal responsibility for all decisions.*`;

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({})) as {
    message?: string;
    context?: {
      stationId?: string;
      officerRank?: string;
      officerName?: string;
      assistantName?: string;
      pageContext?: string;
      recentMessages?: { role: string; content: string }[];
    };
    fileContent?: string;
    fileType?: string;
  };

  const message = body.message?.trim() ?? "";
  const context = body.context ?? {};
  const fileContent = body.fileContent?.trim();
  const fileType = body.fileType;

  if (!message && !fileContent) {
    return new Response(JSON.stringify({ error: "message required" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        const words = DEGRADED_RESPONSE.split(" ");
        let i = 0;
        const interval = setInterval(() => {
          if (i >= words.length) {
            controller.enqueue(encoder.encode("data: [DONE]\n\n"));
            controller.close();
            clearInterval(interval);
            return;
          }
          const chunk = (i === 0 ? "" : " ") + words[i];
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ content: chunk })}\n\n`));
          i++;
        }, 30);
      },
    });
    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  }

  const documentContext = fileContent
    ? `\n\nDOCUMENT UPLOADED BY OFFICER:\nType: ${fileType || "Unknown"}\nExtracted text:\n---\n${fileContent.slice(0, 6000)}\n---\nAnalyze this document: extract all relevant information, suggest correct BNS/BNSS sections, identify parties, dates, and offences. After analysis, offer to add it to the station system.\n\nEnd your response with:\nACTIONS: [{"label": "Add to System", "intent": "Add this document to the station database", "variant": "primary"}, {"label": "Edit Details", "intent": "I want to edit some details before adding", "variant": "secondary"}]`
    : "";

  const officerContext = `\nOfficer: ${context.officerName || "Officer"} (${context.officerRank || "Unknown Rank"})\nStation ID: ${context.stationId || "Unknown"}\nAssistant: ${context.assistantName || "ASSISTANT"}`;

  const messages = [
    { role: "system", content: SYSTEM_PROMPT + officerContext + documentContext },
    ...(context.recentMessages?.slice(-8) ?? []).map((m) => ({ role: m.role, content: m.content })),
    { role: "user", content: message || "Please analyze the uploaded document." },
  ];

  try {
    const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages,
        temperature: 0.3,
        max_tokens: 2048,
        stream: true,
      }),
    });

    if (!groqRes.ok) {
      const text = await groqRes.text().catch(() => "");
      throw new Error(`Groq ${groqRes.status}: ${text}`);
    }

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const reader = groqRes.body?.getReader();
        if (!reader) {
          controller.close();
          return;
        }
        const decoder = new TextDecoder();
        let buffer = "";

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() || "";

            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed.startsWith("data: ")) continue;
              const data = trimmed.slice(6);
              if (data === "[DONE]") {
                controller.enqueue(encoder.encode("data: [DONE]\n\n"));
                controller.close();
                return;
              }
              try {
                const parsed = JSON.parse(data) as {
                  choices?: Array<{ delta?: { content?: string } }>;
                };
                const content = parsed.choices?.[0]?.delta?.content;
                if (content) {
                  controller.enqueue(
                    encoder.encode(`data: ${JSON.stringify({ content })}\n\n`)
                  );
                }
              } catch {
                // skip malformed SSE line
              }
            }
          }
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
        } catch (err) {
          controller.error(err);
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : "Unknown error";
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ content: `AI error: ${errMsg}. ${DEGRADED_RESPONSE}` })}\n\n`
          )
        );
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      },
    });
    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  }
}
