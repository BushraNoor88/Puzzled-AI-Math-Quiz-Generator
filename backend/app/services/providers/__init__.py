"""Provider factory (port of src/lib/llm/index.ts)."""
from app import logger
from app.config import Settings
from app.services.providers.base import LlmProvider, LlmProviderError
from app.services.providers.claude_provider import ClaudeProvider
from app.services.providers.gemini_provider import GeminiProvider
from app.services.providers.mock_provider import MockProvider
from app.services.providers.openai_provider import OpenAiProvider

__all__ = ["get_llm_provider", "LlmProvider", "LlmProviderError"]


def get_llm_provider(s: Settings) -> LlmProvider:
    preferred = s.llm_provider.lower().strip()

    if preferred == "openai" and s.openai_api_key:
        return OpenAiProvider(s.openai_api_key, s.openai_model)
    if preferred in ("claude", "anthropic") and s.anthropic_api_key:
        return ClaudeProvider(s.anthropic_api_key, s.anthropic_model)
    if preferred in ("gemini", "google") and s.gemini_api_key:
        return GeminiProvider(s.gemini_api_key, s.gemini_model)
    if preferred:
        logger.warn(f'LLM_PROVIDER="{preferred}" is set but its matching API key is missing - falling back to auto-detect.')

    if s.openai_api_key:
        return OpenAiProvider(s.openai_api_key, s.openai_model)
    if s.gemini_api_key:
        return GeminiProvider(s.gemini_api_key, s.gemini_model)
    if s.anthropic_api_key:
        return ClaudeProvider(s.anthropic_api_key, s.anthropic_model)
    return MockProvider()
