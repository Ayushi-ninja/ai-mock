import { z } from "zod";

export const GenerateQuizRequest = z.object({
  theme: z.string().min(2).max(80),
  difficulty: z.enum(["easy","moderate","hard"]),
  durationSeconds: z.number().int().min(60).max(7200)
});

export const QuizQuestion = z.object({
  question: z.string().min(8),
  options: z.array(z.string()).length(4),
  correct_answer: z.string()
});
export const QuizPayload = z.object({
  questions: z.array(QuizQuestion).length(10)
});

export type TGenerateQuizRequest = z.infer<typeof GenerateQuizRequest>;
export type TQuizPayload = z.infer<typeof QuizPayload>;
