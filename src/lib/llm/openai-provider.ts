import OpenAI from "openai";
import { LlmProvider, LlmProviderError } from "./types";

export class OpenAiProvider implements LlmProvider {
  readonly name = "openai";
  private client: OpenAI;
  private model: string;

  constructor(apiKey: string, model = "gpt-5.1") {
    this.client = new OpenAI({ apiKey });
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
      const completion = await this.client.chat.completions.create({
        model: this.model,
        temperature,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      });

      const content = completion.choices[0]?.message?.content;
      if (!content) throw new Error("Empty response from OpenAI");
      return content;
    } catch (err) {
      throw new LlmProviderError("OpenAI generation failed", this.name, err);
    }
  }
}
