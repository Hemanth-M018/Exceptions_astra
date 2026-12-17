from __future__ import annotations

import os
from dataclasses import dataclass


@dataclass(frozen=True)
class Settings:
    """Application configuration loaded from environment variables."""

    db_path: str = os.getenv("DM_DB_PATH", os.path.join(os.path.dirname(__file__), "..", "data", "shipments.db"))
    simulation_interval_sec: float = float(os.getenv("DM_SIM_INTERVAL_SEC", "3.5"))
    auto_start_simulator: bool = os.getenv("DM_AUTO_SIM", "true").lower() in ("1", "true", "yes")
    cors_origins: tuple[str, ...] = tuple(
        origin.strip()
        for origin in os.getenv("DM_CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
        if origin.strip()
    )


settings = Settings()
