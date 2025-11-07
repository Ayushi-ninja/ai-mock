import { NextRequest, NextResponse } from "next/server";
import { supabaseService } from "../../../lib/supabase";

export async function POST(req: NextRequest) {
  try {
    const { sessionId, answers } = await req.json();
    const supa = supabaseService();

    // 1️⃣ Get all questions (including topic)
    const { data: questions, error: qErr } = await supa
      .from("quiz_questions")
      .select("id, question, correct_answer, topic")
      .eq("session_id", sessionId);

    if (qErr) throw qErr;
    if (!questions || questions.length === 0)
      throw new Error("No questions found for session.");

    // 2️⃣ Compute results per question
    const results = questions.map((q) => {
      const userAnswer =
        answers.find((a: any) => a.questionId === q.id)?.selectedAnswer ?? null;
      const isCorrect = userAnswer === q.correct_answer;
      return {
        questionId: q.id,
        question: q.question,
        topic: q.topic ?? "General",
        correctAnswer: q.correct_answer,
        userAnswer,
        isCorrect,
      };
    });

    // 3️⃣ Aggregate by topic
    const topicPerformance: Record<
      string,
      { total: number; correct: number }
    > = {};

    results.forEach((r) => {
      if (!topicPerformance[r.topic])
        topicPerformance[r.topic] = { total: 0, correct: 0 };
      topicPerformance[r.topic].total++;
      if (r.isCorrect) topicPerformance[r.topic].correct++;
    });

    // 4️⃣ Compute totals
    const correct = results.filter((r) => r.isCorrect).length;
    const total = results.length;
    const scorePercent = Math.round((correct / total) * 100);

    // 5️⃣ Optionally update session table
    await supa
      .from("quiz_sessions")
      .update({
        status: "completed",
        score_percent: scorePercent,
      })
      .eq("id", sessionId);

    return NextResponse.json({
      correct,
      total,
      scorePercent,
      results,
      topicPerformance,
    });
  } catch (e: any) {
    console.error("💥 SUBMIT ERROR:", e);
    return NextResponse.json(
      { error: e.message ?? "Server error" },
      { status: 500 }
    );
  }
}
