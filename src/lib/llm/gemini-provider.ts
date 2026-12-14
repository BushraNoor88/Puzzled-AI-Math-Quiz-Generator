import { LlmProvider, LlmProviderError } from "./types";

/**
 * Talks to Google's Generative Language API directly over fetch, so no
 * extra SDK dependency is needed. Gemini has a native structured-JSON output
 * mode (`responseMimeType: "application/json"`), same idea as OpenAI's
 * `response_format: json_object` — no prompt-level "return JSON only"
 * workaround needed like the Claude provider requires.
 */
export class GeminiProvider implements LlmProvider {
  readonly name = "gemini";
  private apiKey: string;
  private model: string;

  constructor(apiKey: string, model = "gemini-2.5-flash") {
    this.apiKey = apiKey;
    this.model = model;
  }

  async generateJson({
    systemPrompt,
    userPrompt,
    temperature = 0.9,
  }: {
    systemPrompt: string;
    userPrompt: string;
    temperature?: number;
  }): Promise<string> {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: "user", parts: [{ text: userPrompt }] }],
            generationConfig: {
              temperature,
              responseMimeType: "application/json",
            },
          }),
        }
      );

      if (!res.ok) {
        const body = await res.text();
        throw new Error(`Gemini API returned ${res.status}: ${body}`);
      }

      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) {
        const blockReason = data?.promptFeedback?.blockReason;
        throw new Error(blockReason ? `Gemini blocked the request: ${blockReason}` : "Empty response from Gemini");
      }

      return text.trim();
    } catch (err) {
      throw new LlmProviderError("Gemini generation failed", this.name, err);
    }
  }
}
