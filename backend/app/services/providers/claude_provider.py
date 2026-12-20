import re

import httpx

from app.services.providers.base import LlmProviderError


class ClaudeProvider:
    name = "claude"

    def __init__(self, api_key: str, model: str = "claude-sonnet-5"):
        self.api_key = api_key
        self.model = model

    def generate_json(self, system_prompt: str, user_prompt: str, temperature: float = 0.9) -> str:
        try:
            res = httpx.post(
                "https://api.anthropic.com/v1/messages",
                headers={
                    "Content-Type": "application/json",
                    "x-api-key": self.api_key,
                    "anthropic-version": "2023-06-01",
                },
                json={
                    "model": self.model,
                    "max_tokens": 8000,
                    "temperature": temperature,
                    "system": system_prompt
                    + "\n\nRespond with raw JSON only. No markdown code fences, no commentary before or after the JSON object.",
                    "messages": [{"role": "user", "content": user_prompt}],
                },
                timeout=180,
            )
            if res.status_code >= 400:
                raise RuntimeError(f"Anthropic API returned {res.status_code}: {res.text}")
            blocks = res.json().get("content") or [{}]
            text = blocks[0].get("text")
            if not text:
                raise RuntimeError("Empty response from Claude")
            text = re.sub(r"^```json\s*", "", text, flags=re.I)
            return re.sub(r"```\s*$", "", text).strip()
        except Exception as err:  # noqa: BLE001
            raise LlmProviderError("Claude generation failed", self.name, err) from err
