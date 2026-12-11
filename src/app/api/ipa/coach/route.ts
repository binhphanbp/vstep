import { env } from "@/lib/grading/env";
import { geminiGenerate } from "@/lib/grading/gemini";
import { handleIpaCoach } from "@/lib/grading/ipa-coach-ai";
import { sharedGradeLimiter } from "@/lib/grading/server";

// Short single-word / single-sentence pronunciation review with LOW thinking.
export const maxDuration = 60;

export async function POST(request: Request) {
  return handleIpaCoach(request, {
    env: env(),
    generate: () => geminiGenerate(),
    limiter: sharedGradeLimiter,
    log: (event) => console.info(`[ipa-coach] ${event}`),
  });
}
