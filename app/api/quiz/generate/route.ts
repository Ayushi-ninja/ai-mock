import { NextRequest, NextResponse } from "next/server";
import { openai } from "../../../lib/openai";
import { supabaseService } from "../../../lib/supabase";
import { GenerateQuizRequest, QuizPayload } from "../../../lib/schema";

export const runtime = "nodejs";

async function generateWithAI(theme: string, difficulty: string) {
  const systemPrompt = `
You are a senior assessment designer and domain expert.

Your goal is to design a professional 10-question multiple-choice test (MCQ) for a career theme.

---

### Rules:
1. Identify **key knowledge domains** or subtopics within the given career theme (e.g. for "Data Scientist", include statistics, ML, data wrangling, etc.).
2. Cover a **variety of subtopics** — no two questions should be on exactly the same area.
3. Match the **difficulty** level provided:
   - *Easy*: Basic definitions, fundamentals, simple examples.
   - *Moderate*: Real-world applications, intermediate theory, reasoning.
   - *Hard*: Complex scenarios, advanced problem-solving, domain mastery.
4. Each question must:
   - Be clear, unambiguous, and factual.
   - Have **4 unique options** (A, B, C, D).
   - Specify **1 correct answer**, which must **exactly match one of the options**.
5. Avoid: generic questions, trivia, opinion-based content, or duplicates.
6. **Output only valid JSON** in this format (no extra commentary):

{
  "questions": [
    {
      "question": "string",
      "options": ["string", "string", "string", "string"],
      "correct_answer": "string",
      "topic": "string"
    }
  ]
}

---

### Example Themes:
- Data Scientist → statistics, ML, data cleaning, visualization, SQL
- Cyber Security → network defense, cryptography, threat detection
- Web Developer → frontend, backend, APIs, databases
- Product Manager → agile, roadmap planning, metrics

You must always include the \`topic\` field so each question reflects a distinct area.
`;

  const userPrompt = `
Career Theme: ${theme}
Difficulty Level: ${difficulty}
Create 10 domain-relevant MCQs as per the rules above.
`;

  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    temperature: 0.7,
  });

  const content = completion.choices[0].message?.content?.trim();
  if (!content) throw new Error("Empty response from OpenAI.");

  try {
    const parsed = JSON.parse(content);
    if (!parsed.questions || !Array.isArray(parsed.questions)) {
      throw new Error("Unexpected JSON structure from OpenAI");
    }
    return parsed.questions;
  } catch (err) {
    console.error("❌ OpenAI returned invalid JSON:", content);
    throw new Error("Invalid JSON from OpenAI. Please try again.");
  }
}



export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = GenerateQuizRequest.safeParse(body);
    if (!parsed.success)
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });

    const { theme, difficulty, durationSeconds } = parsed.data;

    // 🔹 Generate quiz via OpenAI
    const questions = await generateWithAI(theme, difficulty);

    const validated = QuizPayload.parse({ questions });
    const supa = supabaseService();

    const { data: sessionRow, error: sessionErr } = await supa
      .from("quiz_sessions")
      .insert({
        theme,
        difficulty,
        duration_seconds: durationSeconds,
        status: "created",
      })
      .select()
      .single();
    if (sessionErr) throw sessionErr;

    const rows = validated.questions.map((q, idx) => ({
      session_id: sessionRow.id,
      q_index: idx,
      question: q.question,
      options: q.options,
      correct_answer: q.correct_answer,
    }));

    const { error: qErr } = await supa.from("quiz_questions").insert(rows);
    if (qErr) throw qErr;

    return NextResponse.json({
      sessionId: sessionRow.id,
      questions: validated.questions,
      durationSeconds,
    });
  } catch (e: any) {
    console.error("💥 SERVER ERROR:", e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
