"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const [theme, setTheme] = useState("Data Scientist");
  const [difficulty, setDifficulty] = useState<"easy"|"moderate"|"hard">("moderate");
  const [duration, setDuration] = useState(600);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const router = useRouter();

  const createQuiz = async () => {
    setErr(null);
    setLoading(true);
    try {
      const res = await fetch("/api/quiz/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          theme,
          difficulty,
          durationSeconds: Number(duration)
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate");
      router.push(`/test/${data.sessionId}`);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">AI Mock Test</h1>
      <div className="grid gap-4">
        <label className="block">
          <span className="text-sm font-medium">Career theme</span>
          <input
            className="mt-1 w-full rounded-xl border p-3"
            value={theme}
            onChange={e=>setTheme(e.target.value)}
            placeholder="e.g., Data Scientist"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium">Difficulty</span>
          <select
            className="mt-1 w-full rounded-xl border p-3"
            value={difficulty}
            onChange={e=>setDifficulty(e.target.value as any)}
          >
            <option value="easy">Easy</option>
            <option value="moderate">Moderate</option>
            <option value="hard">Hard</option>
          </select>
        </label>
        <label className="block">
          <span className="text-sm font-medium">Duration (seconds)</span>
          <input
            type="number"
            className="mt-1 w-full rounded-xl border p-3"
            value={duration}
            onChange={e=>setDuration(Number(e.target.value))}
            min={60}
            max={7200}
          />
        </label>
        <button
          onClick={createQuiz}
          disabled={loading}
          className="rounded-xl bg-black text-white px-5 py-3 disabled:opacity-60"
        >
          {loading ? "Generating..." : "Start Test"}
        </button>
        {err && <p className="text-red-600 text-sm">{err}</p>}
      </div>
      <p className="text-xs text-slate-500">
        We’ll add the timed test, no-back/reload guard, submission & summary in the next step.
      </p>
    </div>
  );
}
