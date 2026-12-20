import httpx

from app.services.providers.base import LlmProviderError


class OpenAiProvider:
    name = "openai"

    def __init__(self, api_key: str, model: str = "gpt-5.1"):
        self.api_key = api_key
        self.model = model

    def generate_json(self, system_prompt: str, user_prompt: str, temperature: float = 0.9) -> str:
        try:
            res = httpx.post(
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {self.api_key}", "Content-Type": "application/json"},
                json={
                    "model": self.model,
                    "temperature": temperature,
                    "response_format": {"type": "json_object"},
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                },
                timeout=120,
            )
            if res.status_code >= 400:
                raise RuntimeError(f"OpenAI API returned {res.status_code}: {res.text}")
            content = (res.json().get("choices") or [{}])[0].get("message", {}).get("content")
            if not content:
                raise RuntimeError("Empty response from OpenAI")
            return content
        except Exception as err:  # noqa: BLE001
            raise LlmProviderError("OpenAI generation failed", self.name, err) from err
