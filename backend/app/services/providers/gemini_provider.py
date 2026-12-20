import httpx

from app.services.providers.base import LlmProviderError


class GeminiProvider:
    name = "gemini"

    def __init__(self, api_key: str, model: str = "gemini-3.5-flash"):
        self.api_key = api_key
        self.model = model

    def generate_json(self, system_prompt: str, user_prompt: str, temperature: float = 0.9) -> str:
        try:
            res = httpx.post(
                f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent",
                params={"key": self.api_key},
                json={
                    "systemInstruction": {"parts": [{"text": system_prompt}]},
                    "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
                    "generationConfig": {"temperature": temperature, "responseMimeType": "application/json"},
                },
                timeout=120,
            )
            if res.status_code >= 400:
                raise RuntimeError(f"Gemini API returned {res.status_code}: {res.text}")
            data = res.json()
            parts = ((data.get("candidates") or [{}])[0].get("content") or {}).get("parts") or [{}]
            text = parts[0].get("text")
            if not text:
                reason = (data.get("promptFeedback") or {}).get("blockReason")
                raise RuntimeError(f"Gemini blocked the request: {reason}" if reason else "Empty response from Gemini")
            return text.strip()
        except Exception as err:  # noqa: BLE001
            raise LlmProviderError("Gemini generation failed", self.name, err) from err
