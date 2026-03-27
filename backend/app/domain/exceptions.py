"""Domain exceptions for ContentBlast."""


class ContentBlastError(Exception):
    """Base exception for all domain errors."""


class LLMProviderError(ContentBlastError):
    """Error communicating with an LLM provider."""

    def __init__(self, provider: str, message: str):
        self.provider = provider
        super().__init__(f"[{provider}] {message}")


class LLMTimeoutError(LLMProviderError):
    """LLM request timed out."""


class LLMAuthenticationError(LLMProviderError):
    """Invalid API key for LLM provider."""


class LLMRateLimitError(LLMProviderError):
    """Rate limited by LLM provider."""


class AllProvidersFailedError(ContentBlastError):
    """All LLM providers in the fallback chain failed."""

    def __init__(self, errors: list[LLMProviderError]):
        self.errors = errors
        details = "; ".join(str(e) for e in errors)
        super().__init__(f"All providers failed: {details}")


class ReferenceAnalysisError(ContentBlastError):
    """Error analyzing reference content."""


class URLFetchError(ContentBlastError):
    """Error fetching content from URL."""


class ContentSafetyError(ContentBlastError):
    """Generated content failed safety filter."""


class InvalidRequestError(ContentBlastError):
    """Invalid generation request."""
