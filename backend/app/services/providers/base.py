"""Provider interface (port of src/lib/llm/types.ts)."""
from typing import Protocol


class LlmProviderError(Exception):
    def __init__(self, message: str, provider: str, cause: Exception | None = None):
        super().__init__(message)
        self.provider = provider
        self.cause = cause


class LlmProvider(Protocol):
    name: str
    model: str | None

    def generate_json(self, system_prompt: str, user_prompt: str, temperature: float = 0.9) -> str: ...
