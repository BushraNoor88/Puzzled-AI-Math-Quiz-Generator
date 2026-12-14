import { LlmProvider, LlmProviderError } from "./types";

/**
 * Talks to the Anthropic Messages API directly over fetch, so swapping in
 * Claude requires no extra SDK dependency. Instructs the model to reply with
 * raw JSON only (no prose, no markdown fences) since Claude has no native
 * "json_object" response mode like OpenAI.
 */
export class ClaudeProvider implements LlmProvider {
  readonly name = "claude";
  private apiKey: string;
  private model: string;

  constructor(apiKey: string, model = "claude-sonnet-5") {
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
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": this.apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: this.model,
          max_tokens: 8000,
          temperature,
          system: `${systemPrompt}\n\nRespond with raw JSON only. No markdown code fences, no commentary before or after the JSON object.`,
          messages: [{ role: "user", content: userPrompt }],
        }),
      });

      if (!res.ok) {
        const body = await res.text();
        throw new Error(`Anthropic API returned ${res.status}: ${body}`);
      }

      const data = await res.json();
      const text = data?.content?.[0]?.text;
      if (!text) throw new Error("Empty response from Claude");

      // Strip accidental markdown fences defensively.
      return text.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim();
    } catch (err) {
      throw new LlmProviderError("Claude generation failed", this.name, err);
    }
  }
}
