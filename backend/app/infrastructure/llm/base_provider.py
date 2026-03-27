"""Base HTTP provider with shared retry/timeout logic.

All LLM providers that use OpenAI-compatible APIs inherit from this.
Providers with vendor-specific APIs (Anthropic) override as needed.
"""

from __future__ import annotations

import time
from typing import AsyncIterator

import httpx

from app.config import settings
from app.domain.entities import LLMModel, LLMRequest, LLMResponse
from app.domain.exceptions import (
    LLMAuthenticationError,
    LLMProviderError,
    LLMRateLimitError,
    LLMTimeoutError,
)
from app.domain.interfaces import ABCLLMProvider


class BaseOpenAICompatibleProvider(ABCLLMProvider):
    """Base for providers using OpenAI-compatible chat completions API.

    Subclasses only need to set: _model_enum, _api_key, _base_url, _model_id.
    """

    _model_enum: LLMModel
    _api_key: str
    _base_url: str
    _model_id: str

    def __init__(self, api_key: str, base_url: str, model_id: str):
        self._api_key = api_key
        self._base_url = base_url.rstrip("/")
        self._model_id = model_id

    @property
    def model_name(self) -> LLMModel:
        return self._model_enum

    def _headers(self) -> dict[str, str]:
        return {
            "Authorization": f"Bearer {self._api_key}",
            "Content-Type": "application/json",
        }

    def _build_body(self, request: LLMRequest, stream: bool = False) -> dict:
        return {
            "model": self._model_id,
            "messages": [
                {"role": "system", "content": request.system_prompt},
                {"role": "user", "content": request.user_prompt},
            ],
            "max_tokens": request.max_tokens,
            "temperature": request.temperature,
            "stream": stream,
        }

    def _handle_error(self, status_code: int, body: str) -> None:
        name = self._model_enum.value
        if status_code == 401:
            raise LLMAuthenticationError(name, "Invalid API key")
        if status_code == 429:
            raise LLMRateLimitError(name, "Rate limited")
        raise LLMProviderError(name, f"HTTP {status_code}: {body[:200]}")

    async def generate(self, request: LLMRequest) -> LLMResponse:
        t0 = time.monotonic()
        timeout = httpx.Timeout(settings.llm_timeout, connect=5.0)
        try:
            async with httpx.AsyncClient(timeout=timeout) as client:
                resp = await client.post(
                    f"{self._base_url}/chat/completions",
                    headers=self._headers(),
                    json=self._build_body(request),
                )
        except httpx.TimeoutException:
            raise LLMTimeoutError(
                self._model_enum.value,
                f"Timed out after {settings.llm_timeout}s",
            )

        if resp.status_code != 200:
            self._handle_error(resp.status_code, resp.text)

        data = resp.json()
        content = data["choices"][0]["message"]["content"]
        usage = data.get("usage", {})
        latency = int((time.monotonic() - t0) * 1000)

        return LLMResponse(
            content=content,
            model=self._model_enum,
            model_name=self._model_id,
            input_tokens=usage.get("prompt_tokens", 0),
            output_tokens=usage.get("completion_tokens", 0),
            latency_ms=latency,
        )

    async def stream(self, request: LLMRequest) -> AsyncIterator[str]:
        timeout = httpx.Timeout(settings.llm_timeout, connect=5.0)
        try:
            async with httpx.AsyncClient(timeout=timeout) as client:
                async with client.stream(
                    "POST",
                    f"{self._base_url}/chat/completions",
                    headers=self._headers(),
                    json=self._build_body(request, stream=True),
                ) as resp:
                    if resp.status_code != 200:
                        body = await resp.aread()
                        self._handle_error(resp.status_code, body.decode())

                    async for line in resp.aiter_lines():
                        if not line.startswith("data: "):
                            continue
                        payload = line[6:]
                        if payload.strip() == "[DONE]":
                            break
                        import json
                        try:
                            chunk = json.loads(payload)
                            delta = chunk["choices"][0].get("delta", {}).get("content", "")
                            if delta:
                                yield delta
                        except (json.JSONDecodeError, KeyError, IndexError):
                            continue
        except httpx.TimeoutException:
            raise LLMTimeoutError(
                self._model_enum.value,
                f"Stream timed out after {settings.llm_timeout}s",
            )

    async def validate_key(self) -> bool:
        try:
            timeout = httpx.Timeout(10.0, connect=5.0)
            async with httpx.AsyncClient(timeout=timeout) as client:
                resp = await client.get(
                    f"{self._base_url}/models",
                    headers=self._headers(),
                )
                return resp.status_code == 200
        except Exception:
            return False
