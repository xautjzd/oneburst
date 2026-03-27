"""Anthropic Claude provider.

Claude uses a vendor-specific API format (not OpenAI-compatible),
so we override generate() and stream() with Anthropic's message API.
"""

from __future__ import annotations

import json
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


class AnthropicProvider(ABCLLMProvider):
    _model_enum = LLMModel.CLAUDE

    def __init__(
        self,
        api_key: str = "",
        base_url: str = "",
        model_id: str = "",
    ):
        self._api_key = api_key or settings.anthropic_api_key
        self._base_url = (base_url or settings.anthropic_base_url).rstrip("/")
        self._model_id = model_id or settings.anthropic_model

    @property
    def model_name(self) -> LLMModel:
        return self._model_enum

    def _headers(self) -> dict[str, str]:
        return {
            "x-api-key": self._api_key,
            "anthropic-version": "2023-06-01",
            "content-type": "application/json",
        }

    def _build_body(self, request: LLMRequest, stream: bool = False) -> dict:
        body: dict = {
            "model": self._model_id,
            "max_tokens": request.max_tokens,
            "system": request.system_prompt,
            "messages": [{"role": "user", "content": request.user_prompt}],
        }
        if stream:
            body["stream"] = True
        return body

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
                    f"{self._base_url}/v1/messages",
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
        content = ""
        for block in data.get("content", []):
            if block.get("type") == "text":
                content += block["text"]

        usage = data.get("usage", {})
        latency = int((time.monotonic() - t0) * 1000)

        return LLMResponse(
            content=content,
            model=self._model_enum,
            model_name=self._model_id,
            input_tokens=usage.get("input_tokens", 0),
            output_tokens=usage.get("output_tokens", 0),
            latency_ms=latency,
        )

    async def stream(self, request: LLMRequest) -> AsyncIterator[str]:
        timeout = httpx.Timeout(settings.llm_timeout, connect=5.0)
        try:
            async with httpx.AsyncClient(timeout=timeout) as client:
                async with client.stream(
                    "POST",
                    f"{self._base_url}/v1/messages",
                    headers=self._headers(),
                    json=self._build_body(request, stream=True),
                ) as resp:
                    if resp.status_code != 200:
                        body = await resp.aread()
                        self._handle_error(resp.status_code, body.decode())

                    async for line in resp.aiter_lines():
                        if not line.startswith("data: "):
                            continue
                        try:
                            event_data = json.loads(line[6:])
                            if event_data.get("type") == "content_block_delta":
                                delta = event_data.get("delta", {})
                                if delta.get("type") == "text_delta":
                                    yield delta["text"]
                        except (json.JSONDecodeError, KeyError):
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
                resp = await client.post(
                    f"{self._base_url}/v1/messages",
                    headers=self._headers(),
                    json={
                        "model": self._model_id,
                        "max_tokens": 1,
                        "messages": [{"role": "user", "content": "hi"}],
                    },
                )
                return resp.status_code == 200
        except Exception:
            return False
