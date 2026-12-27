import os
from pathlib import Path
from typing import Any, Literal

from pydantic import Field, SecretStr, field_validator, model_validator
from pydantic_settings import (
    BaseSettings,
    EnvSettingsSource,
    PydanticBaseSettingsSource,
    SettingsConfigDict,
)

ON_VERCEL = os.getenv("VERCEL") == "1" and os.getenv("VERCEL_ENV") != "development"
ENV_FILE = Path(__file__).resolve().parents[2] / ".env"


class OperationalEnvironment(EnvSettingsSource):
    """Keep process overrides for operational settings, never for credentials."""

    def __call__(self) -> dict[str, Any]:
        values = super().__call__()
        for name, field in self.settings_cls.model_fields.items():
            if field.annotation is SecretStr or name == "smtp_username":
                values.pop(name, None)
        return values


class Settings(BaseSettings):
    """Only this module reads environment configuration."""

    model_config = SettingsConfigDict(
        env_file=ENV_FILE, env_file_encoding="utf-8-sig", extra="ignore", hide_input_in_errors=True
    )

    host: str = "127.0.0.1"
    port: int = Field(8000, ge=1, le=65535)
    log_level: Literal["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"] = "INFO"
    open_meteo_key: SecretStr = SecretStr("")
    demo_only: bool = True
    demo_heartbeat_seconds: int = Field(20, ge=10, le=60)
    demo_lease_seconds: int = Field(120, ge=30, le=600)
    demo_session_seconds: int = Field(1800, ge=600, le=7200)
    mongodb_uri: SecretStr = Field(min_length=1)
    mongodb_database: str = ""
    jwt_secret: SecretStr
    jwt_expiration_ms: int = Field(86400000, gt=0)
    smtp_host: str = ""
    smtp_port: int = Field(587, ge=1, le=65535)
    smtp_username: str = ""
    smtp_password: SecretStr = SecretStr("")
    smtp_from_email: str = ""
    smtp_from_name: str = "Cipher AI"
    smtp_use_tls: bool = True
    smtp_use_ssl: bool = False
    groq_api_key_1: SecretStr = SecretStr("")
    groq_api_key_2: SecretStr = SecretStr("")
    groq_api_key_3: SecretStr = SecretStr("")
    groq_api_key_4: SecretStr = SecretStr("")
    groq_api_key_5: SecretStr = SecretStr("")
    groq_api_model: str = "llama-3.3-70b-versatile"
    groq_vision_model: str = "llama-3.2-11b-vision-preview"
    groq_api_url: str = "https://api.groq.com/openai/v1/chat/completions"
    tavily_api_key: SecretStr = SecretStr("")
    cors_allowed_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5500",
        "http://127.0.0.1:5500",
    ]

    @classmethod
    def settings_customise_sources(
        cls,
        settings_cls: type[BaseSettings],
        init_settings: PydanticBaseSettingsSource,
        env_settings: PydanticBaseSettingsSource,
        dotenv_settings: PydanticBaseSettingsSource,
        file_secret_settings: PydanticBaseSettingsSource,
    ) -> tuple[PydanticBaseSettingsSource, ...]:
        if ON_VERCEL:
            # Never use a developer's local file to fill missing deployment secrets.
            return init_settings, env_settings
        return init_settings, OperationalEnvironment(settings_cls), dotenv_settings

    @model_validator(mode="after")
    def smtp_transport(self) -> "Settings":
        if self.demo_heartbeat_seconds * 3 > self.demo_lease_seconds:
            raise ValueError("Allow at least three heartbeat intervals per demo lease")
        if self.smtp_use_tls == self.smtp_use_ssl:
            raise ValueError("Enable exactly one of SMTP_USE_TLS and SMTP_USE_SSL")
        if bool(self.smtp_username) != bool(self.smtp_password.get_secret_value()):
            raise ValueError("Configure SMTP_USERNAME and SMTP_PASSWORD together")
        return self

    @field_validator("jwt_secret")
    @classmethod
    def signing_key(cls, value: SecretStr) -> SecretStr:
        if len(value.get_secret_value().encode()) < 32:
            raise ValueError("JWT_SECRET must contain at least 32 bytes")
        return value

    @property
    def groq_keys(self) -> list[str]:
        keys = (
            self.groq_api_key_1,
            self.groq_api_key_2,
            self.groq_api_key_3,
            self.groq_api_key_4,
            self.groq_api_key_5,
        )
        return [key.get_secret_value().strip() for key in keys if key.get_secret_value().strip()]
