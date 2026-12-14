/**
 * Every LLM provider (OpenAI, Anthropic, a local model, ...) implements this
 * single method. The rest of the app never imports a vendor SDK directly —
 * it only talks to `LlmProvider`. To add a new model, drop a new file in
 * this folder and register it in `index.ts`.
 */
export interface LlmProvider {
  readonly name: string;
  generateJson(params: {
    systemPrompt: string;
    userPrompt: string;
    /** 0-1, higher = more varied phrasing/numbers between generations */
    temperature?: number;
  }): Promise<string>;
}

export class LlmProviderError extends Error {
  constructor(message: string, public readonly provider: string, public readonly cause?: unknown) {
    super(message);
    this.name = "LlmProviderError";
  }
}
