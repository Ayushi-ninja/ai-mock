"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Question = {
  id: string;
  question: string;
  options: string[];
  correct_answer?: string;
};

export default function ClientTestPage({ id }: { id: string }) {
  const [session, setSession] = useState<any>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  // prevent back/reload data loss
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  // load session + questions
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/quiz/session/${id}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setSession(data.session);
        setQuestions(data.questions);
        setTimeLeft(data.session.duration_seconds);
      } catch (e: any) {
        setError(e.message);
      }
    })();
  }, [id]);

  // countdown timer
  useEffect(() => {
    if (submitted || timeLeft <= 0) return;
    const t = setInterval(() => setTimeLeft((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [timeLeft, submitted]);

  // auto-submit
  useEffect(() => {
    if (timeLeft === 0 && !submitted && questions.length > 0) submit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft]);

  const handleSelect = (qid: string, option: string) =>
    setAnswers((prev) => ({ ...prev, [qid]: option }));

  const submit = async () => {
    setSubmitted(true);
    try {
      const payload = {
        sessionId: session.id,
        answers: Object.entries(answers).map(([questionId, selectedAnswer]) => ({
          questionId,
          selectedAnswer,
        })),
      };
      const res = await fetch("/api/quiz/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setResult(data);
    } catch (e: any) {
      setError(e.message);
    }
  };

  if (error) return <div className="text-red-600">Error: {error}</div>;
  if (!session || questions.length === 0)
    return <div className="animate-pulse">Loading test...</div>;

  if (result)
  return (
    <div className="min-h-screen bg-gray-100 flex justify-center py-12 px-4">
      <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-3xl space-y-8">
        <h1 className="text-3xl font-bold text-center text-gray-800">
          Test Summary
        </h1>

        {/* Overall Score */}
        <div className="text-center space-y-2">
          <p className="text-gray-700 text-lg">
            You scored{" "}
            <span className="font-bold text-blue-600">
              {result.correct}/{result.total}
            </span>{" "}
            ({result.scorePercent}%)
          </p>

          <div className="w-full bg-gray-200 h-3 rounded-full overflow-hidden">
            <div
              className="h-3 bg-blue-600 transition-all"
              style={{ width: `${result.scorePercent}%` }}
            />
          </div>
        </div>

        {/* Topic-wise Performance */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-800">
            Performance by Topic
          </h2>
          <div className="grid gap-3">
            {Object.entries(result.topicPerformance).map(
              ([topic, data]: any) => {
                const percent = Math.round(
                  (data.correct / data.total) * 100
                );
                return (
                  <div
                    key={topic}
                    className="border rounded-lg p-4 bg-gray-50 flex justify-between items-center"
                  >
                    <div>
                      <p className="font-medium text-gray-800">{topic}</p>
                      <p className="text-sm text-gray-600">
                        {data.correct}/{data.total} correct
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-32 bg-gray-200 h-2 rounded-full overflow-hidden">
                        <div
                          className="h-2 bg-green-500 transition-all"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                      <span className="text-sm font-semibold text-gray-700">
                        {percent}%
                      </span>
                    </div>
                  </div>
                );
              }
            )}
          </div>
        </div>

        {/* Buttons */}
        <div className="flex justify-center gap-4 pt-4">
          <button
            onClick={() => location.reload()}
            className="rounded-lg bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 font-semibold"
          >
            Retake Test
          </button>
          <button
            onClick={() => router.push("/")}
            className="rounded-lg bg-gray-200 hover:bg-gray-300 text-gray-800 px-6 py-2 font-semibold"
          >
            Back Home
          </button>
        </div>
      </div>
    </div>
  );


  return (
  <div className="min-h-screen bg-gray-100 flex justify-center py-10 px-4">
    <div className="w-full max-w-3xl space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center bg-white p-4 rounded-xl shadow">
        <h2 className="font-bold text-2xl text-gray-800">{session.theme} Test</h2>
        <div className="font-mono text-lg text-gray-700">
          ⏱ {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, "0")}
        </div>
      </div>

      {/* Questions */}
      <div className="space-y-6">
        {questions.map((q, idx) => (
          <div
            key={q.id}
            className="p-6 border border-gray-200 rounded-xl bg-white shadow-sm hover:shadow-md transition-shadow duration-200"
          >
            <div className="font-semibold text-gray-900 mb-3">
              {idx + 1}. {q.question}
            </div>
            <div className="grid gap-3">
              {q.options.map((opt) => (
                <label
                  key={opt}
                  className={`block border rounded-lg p-3 cursor-pointer text-gray-800 transition-colors duration-150 ${
                    answers[q.id] === opt
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-gray-50 hover:bg-gray-100"
                  }`}
                >
                  <input
                    type="radio"
                    name={q.id}
                    value={opt}
                    checked={answers[q.id] === opt}
                    onChange={() => handleSelect(q.id, opt)}
                    className="hidden"
                  />
                  {opt}
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Submit button */}
      <div className="flex justify-end">
        <button
          onClick={submit}
          disabled={submitted}
          className="rounded-lg bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 font-semibold shadow disabled:opacity-60"
        >
          {submitted ? "Submitting..." : "Submit Test"}
        </button>
      </div>
    </div>
  </div>
);

}
