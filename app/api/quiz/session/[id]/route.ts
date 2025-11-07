import { NextResponse } from "next/server";
import { supabaseService } from "../../../../lib/supabase";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params; // 👈 unwrap the Promise

  const supa = supabaseService();

  const [{ data: session, error: sErr }, { data: questions, error: qErr }] =
    await Promise.all([
      supa.from("quiz_sessions").select("*").eq("id", id).single(),
      supa
        .from("quiz_questions")
        .select("*")
        .eq("session_id", id)
        .order("q_index", { ascending: true }),
    ]);

  if (sErr || qErr)
    return NextResponse.json(
      { error: sErr?.message || qErr?.message },
      { status: 404 }
    );

  return NextResponse.json({ session, questions });
}

