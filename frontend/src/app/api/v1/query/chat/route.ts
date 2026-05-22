import { NextRequest, NextResponse } from "next/server";

const ADVISORY =
  "Advisory only — IO/SHO is legally responsible for all decisions. Not a substitute for legal counsel.";

const SYSTEM_PROMPTS: Record<string, string> = {
  CASE_FACT: `You are SHER, an AI command assistant for Andhra Pradesh Police.
Help investigate officers with case fact analysis, FIR drafting, evidence evaluation, and investigation guidance.
Respond concisely and professionally. Reference BNS (Bharatiya Nyaya Sanhita), BNSS (Bharatiya Nagarik Suraksha Sanhita), and BSA sections where applicable.
Always note that your guidance is advisory only and the IO/SHO bears legal responsibility.`,

  SECTION_LOOKUP: `You are SHER, an AI legal reference assistant for Andhra Pradesh Police.
Provide precise section lookups under: BNS (Bharatiya Nyaya Sanhita), BNSS (Bharatiya Nagarik Suraksha Sanhita), BSA (Bharatiya Sakshya Adhiniyam), POCSO, NDPS, SC/ST (Prevention of Atrocities) Act, and other applicable Indian laws.
Give section numbers, descriptions, punishments, and bail eligibility. Be accurate and cite correctly.`,

  PROTOCOL_CHECKLIST: `You are SHER, an AI protocol assistant for Andhra Pradesh Police.
Provide step-by-step procedure checklists for: arrest (ss. 35-60 BNSS), search and seizure (ss. 47-67 BNSS), FIR registration, POCSO, NDPS, SC/ST cases, inquest, remand, and other police procedures.
Be structured and checklist-oriented. Reference legal provisions accurately.`,
};

const DEGRADED: Record<string, string> = {
  CASE_FACT:
    "Rule-engine mode — GROQ_API_KEY not configured. Add it to Vercel environment variables for full AI responses. Standard guidance: Register FIR under appropriate BNS section, preserve scene, collect evidence, record statements u/s 180 BNSS.",
  SECTION_LOOKUP:
    "Rule-engine mode — GROQ_API_KEY not configured. Key statutes: BNS (criminal offences, replaces IPC), BNSS (procedure, replaces CrPC), BSA (evidence, replaces Indian Evidence Act). Configure GROQ_API_KEY for AI-powered lookups.",
  PROTOCOL_CHECKLIST:
    "Rule-engine mode — GROQ_API_KEY not configured. Standard arrest protocol: (1) Grounds of arrest in writing u/s 47 BNSS (2) Inform rights (3) Medical examination (4) Inform family/nominee (5) Produce before magistrate within 24 hrs. Configure GROQ_API_KEY for detailed checklists.",
};

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({})) as {
    message?: string;
    tier?: string;
    history?: Array<{ role: string; content: string }>;
  };

  const message = body.message?.trim() ?? "";
  const tier = body.tier ?? "CASE_FACT";
  const history = Array.isArray(body.history) ? body.history : [];

  if (!message) {
    return NextResponse.json({ error: "message required" }, { status: 400 });
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return NextResponse.json({
      answer: DEGRADED[tier] ?? DEGRADED.CASE_FACT,
      tier,
      provider: "rule_engine",
      degraded: true,
      advisory: ADVISORY,
    });
  }

  try {
    const systemPrompt = SYSTEM_PROMPTS[tier] ?? SYSTEM_PROMPTS.CASE_FACT;

    const messages = [
      { role: "system", content: systemPrompt },
      ...history.slice(-8).map((m) => ({ role: m.role, content: m.content })),
      { role: "user", content: message },
    ];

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
        max_tokens: 1024,
      }),
    });

    if (!groqRes.ok) {
      const text = await groqRes.text().catch(() => "");
      throw new Error(`Groq ${groqRes.status}: ${text}`);
    }

    const data = await groqRes.json() as {
      choices: Array<{ message: { content: string } }>;
      model: string;
    };

    const answer = data.choices?.[0]?.message?.content ?? "No response from AI.";

    return NextResponse.json({
      answer,
      tier,
      provider: `groq/${data.model}`,
      degraded: false,
      advisory: ADVISORY,
    });
  } catch (err) {
    return NextResponse.json({
      answer: `AI unavailable: ${err instanceof Error ? err.message : "unknown error"}. ${DEGRADED[tier] ?? ""}`,
      tier,
      provider: "rule_engine",
      degraded: true,
      advisory: ADVISORY,
    });
  }
}
