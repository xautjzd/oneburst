"""Dynamic LLM configuration storage with persistent storage."""

from __future__ import annotations

import json
import os
import threading
from dataclasses import dataclass, field
from pathlib import Path
from typing import Optional

from app.domain.entities import LLMModel


@dataclass
class LLMConfig:
    api_key: str = ""
    base_url: str = ""
    model_id: str = ""


def _get_config_path() -> Path:
    data_dir = Path(__file__).parent.parent.parent.parent / "data"
    data_dir.mkdir(exist_ok=True)
    return data_dir / "llm_config.json"


class LLMConfigStore:
    """Thread-safe persistent store for dynamic LLM configurations.
    
    Configurations are loaded from environment on startup,
    then can be overridden via API at runtime.
    Changes are persisted to a JSON file.
    """

    _instance: Optional[LLMConfigStore] = None
    _lock = threading.Lock()

    def __init__(self):
        self._configs: dict[LLMModel, LLMConfig] = {}
        self._defaults: dict[LLMModel, LLMConfig] = {}
        self._config_path = _get_config_path()

    @classmethod
    def get_instance(cls) -> LLMConfigStore:
        if cls._instance is None:
            with cls._lock:
                if cls._instance is None:
                    cls._instance = cls()
                    cls._instance._initialize()
        return cls._instance

    def _initialize(self):
        from app.config import settings
        
        defaults = {
            LLMModel.GPT: LLMConfig(
                api_key=settings.openai_api_key,
                base_url=settings.openai_base_url,
                model_id=settings.openai_model,
            ),
            LLMModel.CLAUDE: LLMConfig(
                api_key=settings.anthropic_api_key,
                base_url=settings.anthropic_base_url,
                model_id=settings.anthropic_model,
            ),
            LLMModel.DEEPSEEK: LLMConfig(
                api_key=settings.deepseek_api_key,
                base_url=settings.deepseek_base_url,
                model_id=settings.deepseek_model,
            ),
            LLMModel.QWEN: LLMConfig(
                api_key=settings.qwen_api_key,
                base_url=settings.qwen_base_url,
                model_id=settings.qwen_model,
            ),
            LLMModel.KIMI: LLMConfig(
                api_key=settings.kimi_api_key,
                base_url=settings.kimi_base_url,
                model_id=settings.kimi_model,
            ),
            LLMModel.GLM: LLMConfig(
                api_key=settings.glm_api_key,
                base_url=settings.glm_base_url,
                model_id=settings.glm_model,
            ),
        }
        self._defaults = defaults
        self._configs = {k: LLMConfig(**v.__dict__) for k, v in defaults.items()}
        
        self._load_from_file()

    def _load_from_file(self):
        if not self._config_path.exists():
            return
        
        try:
            with open(self._config_path, "r", encoding="utf-8") as f:
                data = json.load(f)
            
            for model_str, config_dict in data.items():
                try:
                    model = LLMModel(model_str)
                    if model in self._configs:
                        self._configs[model] = LLMConfig(
                            api_key=config_dict.get("api_key", ""),
                            base_url=config_dict.get("base_url", ""),
                            model_id=config_dict.get("model_id", ""),
                        )
                except ValueError:
                    continue
        except Exception:
            pass

    def _save_to_file(self):
        data = {}
        for model, config in self._configs.items():
            data[model.value] = {
                "api_key": config.api_key,
                "base_url": config.base_url,
                "model_id": config.model_id,
            }
        
        with open(self._config_path, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=2)

    def get_config(self, model: LLMModel) -> LLMConfig:
        return self._configs.get(model, LLMConfig())

    def update_config(self, model: LLMModel, api_key: str = "", base_url: str = "", model_id: str = "") -> None:
        if model not in self._configs:
            self._configs[model] = LLMConfig()
        
        config = self._configs[model]
        if api_key:
            config.api_key = api_key
        if base_url:
            config.base_url = base_url
        if model_id:
            config.model_id = model_id
        
        self._save_to_file()

    def get_all_configs(self) -> dict[LLMModel, LLMConfig]:
        return self._configs.copy()

    def is_configured(self, model: LLMModel) -> bool:
        config = self._configs.get(model)
        return config is not None and bool(config.api_key)

    def reset_to_default(self, model: LLMModel) -> None:
        if model in self._defaults:
            default = self._defaults[model]
            self._configs[model] = LLMConfig(
                api_key=default.api_key,
                base_url=default.base_url,
                model_id=default.model_id,
            )
            self._save_to_file()


def get_config_store() -> LLMConfigStore:
    return LLMConfigStore.get_instance()
