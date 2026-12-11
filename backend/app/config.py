from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit
from pydantic import field_validator, model_validator


LOCAL_HOSTS = {"localhost", "127.0.0.1", "::1", "db", "postgres"}


def normalise_database_url(value: str) -> str:
    """Accept the address exactly as Supabase or Render shows it.

    postgres:// and postgresql:// become postgresql+psycopg:// (the driver this app installs),
    and a database on another machine gets sslmode=require unless an sslmode is already given.
    """
    value = value.strip()
    for prefix in ("postgres://", "postgresql://"):
        if value.startswith(prefix):
            value = "postgresql+psycopg://" + value[len(prefix):]
    if not value.startswith("postgresql+psycopg://"):
        return value
    parts = urlsplit(value)
    query = dict(parse_qsl(parts.query))
    if "sslmode" not in query and (parts.hostname or "") not in LOCAL_HOSTS:
        query["sslmode"] = "require"
    return urlunsplit(parts._replace(query=urlencode(query)))


class Settings(BaseSettings):
    environment: str = "development"
    business_timezone: str = "Africa/Nairobi"
    app_name: str = "Biashara360 API"
    database_url: str = "sqlite:///./biashara360.db"
    # Connections kept open to PostgreSQL. Supabase's free pooler allows only a few per project.
    db_pool_size: int = 5
    db_max_overflow: int = 5
    secret_key: str = "change-this-secret-in-production"
    access_token_minutes: int = 30
    refresh_token_days: int = 7
    sentry_dsn: str = ""
    # M-Pesa Paybill (Daraja). Payment monitoring and bill QR codes stay off until key, secret,
    # Paybill number, public address and callback token are set. Staff can always enter receipts by hand.
    mpesa_environment: str = "sandbox"  # sandbox or production
    mpesa_base_url: str = ""  # optional override of the Daraja address
    mpesa_consumer_key: str = ""
    mpesa_consumer_secret: str = ""
    mpesa_shortcode: str = ""  # the business Paybill number
    mpesa_business_name: str = ""  # name shown with the QR code; defaults to the app name
    mpesa_callback_url: str = ""  # public HTTPS address of this server, e.g. https://pos.example.co.ke
    mpesa_callback_token: str = ""  # long random secret, part of the address Safaricom posts payments to
    # Seconds between background retries of kitchen tickets whose printer could not be reached (0 turns it off).
    print_retry_seconds: int = 30
    allowed_origins: str = "http://localhost:5173,http://127.0.0.1:5173,http://127.0.0.1:5500"
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @field_validator("database_url")
    @classmethod
    def normalise_database_url(cls, value: str) -> str:
        return normalise_database_url(value)

    @model_validator(mode="after")
    def production_secret(self):
        if self.environment == "production" and (len(self.secret_key) < 32 or self.secret_key in {"change-this-secret-in-production", "replace-with-a-long-random-secret"}):
            raise ValueError("Production requires a unique SECRET_KEY of at least 32 characters")
        return self

    @property
    def mpesa_enabled(self) -> bool:
        return all((self.mpesa_consumer_key, self.mpesa_consumer_secret, self.mpesa_shortcode,
                    self.mpesa_callback_url, len(self.mpesa_callback_token) >= 16))

    @property
    def origins(self) -> list[str]:
        return [x.strip().rstrip("/") for x in self.allowed_origins.split(",") if x.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
