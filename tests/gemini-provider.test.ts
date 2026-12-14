import { describe, it, expect, vi, afterEach } from "vitest";
import { GeminiProvider } from "@/lib/llm/gemini-provider";
import { LlmProviderError } from "@/lib/llm/types";

const originalFetch = global.fetch;

afterEach(() => {
  global.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe("GeminiProvider", () => {
  it("sends systemInstruction, contents, and JSON response mode in the request body", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }] }),
    });
    global.fetch = fetchMock as unknown as typeof fetch;

    const provider = new GeminiProvider("test-key");
    await provider.generateJson({ systemPrompt: "SYS", userPrompt: "USER", temperature: 0.7 });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain("generativelanguage.googleapis.com");
    expect(url).toContain("key=test-key");

    const body = JSON.parse(init.body);
    expect(body.systemInstruction.parts[0].text).toBe("SYS");
    expect(body.contents[0].parts[0].text).toBe("USER");
    expect(body.generationConfig.temperature).toBe(0.7);
    expect(body.generationConfig.responseMimeType).toBe("application/json");
  });

  it("extracts text from a successful response", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ candidates: [{ content: { parts: [{ text: '{"quizTitle":"Test"}' }] } }] }),
    }) as unknown as typeof fetch;

    const provider = new GeminiProvider("test-key");
    const result = await provider.generateJson({ systemPrompt: "", userPrompt: "" });
    expect(result).toBe('{"quizTitle":"Test"}');
  });

  it("throws a descriptive LlmProviderError on a non-OK HTTP response", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      text: async () => "Rate limit exceeded",
    }) as unknown as typeof fetch;

    const provider = new GeminiProvider("test-key");
    await expect(provider.generateJson({ systemPrompt: "", userPrompt: "" })).rejects.toThrow(LlmProviderError);
  });

  it("surfaces a clear error when the prompt was blocked", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ promptFeedback: { blockReason: "SAFETY" } }),
    }) as unknown as typeof fetch;

    const provider = new GeminiProvider("test-key");
    try {
      await provider.generateJson({ systemPrompt: "", userPrompt: "" });
      expect.unreachable("should have thrown");
    } catch (err) {
      expect(err).toBeInstanceOf(LlmProviderError);
      const cause = (err as LlmProviderError).cause;
      expect(cause).toBeInstanceOf(Error);
      expect((cause as Error).message).toMatch(/blocked/i);
    }
  });
});
