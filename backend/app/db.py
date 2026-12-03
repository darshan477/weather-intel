"""SQLAlchemy persistence: saved locations (PostgreSQL in production)."""

from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import DateTime, Float, Integer, String, UniqueConstraint, select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

from .config import get_settings, normalize_database_url

settings = get_settings()
DATABASE_URL = normalize_database_url(settings.database_url)

engine = create_async_engine(DATABASE_URL, pool_pre_ping=True)
SessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


class SavedLocation(Base):
    __tablename__ = "saved_locations"
    __table_args__ = (
        UniqueConstraint("client_id", "latitude", "longitude", name="uq_client_location"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    client_id: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    country: Mapped[str | None] = mapped_column(String(120))
    country_code: Mapped[str | None] = mapped_column(String(8))
    admin1: Mapped[str | None] = mapped_column(String(160))
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    timezone: Mapped[str | None] = mapped_column(String(80))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )


async def init_db() -> None:
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.create_all)


async def list_saved(client_id: str) -> list[SavedLocation]:
    async with SessionLocal() as session:
        result = await session.scalars(
            select(SavedLocation)
            .where(SavedLocation.client_id == client_id)
            .order_by(SavedLocation.created_at.asc())
        )
        return list(result)


async def add_saved(client_id: str, payload: dict) -> SavedLocation:
    async with SessionLocal() as session:
        existing = await session.scalar(
            select(SavedLocation).where(
                SavedLocation.client_id == client_id,
                SavedLocation.latitude == payload["latitude"],
                SavedLocation.longitude == payload["longitude"],
            )
        )
        if existing:
            return existing
        row = SavedLocation(client_id=client_id, **payload)
        session.add(row)
        await session.commit()
        await session.refresh(row)
        return row


async def delete_saved(client_id: str, location_id: int) -> bool:
    async with SessionLocal() as session:
        row = await session.scalar(
            select(SavedLocation).where(
                SavedLocation.id == location_id,
                SavedLocation.client_id == client_id,
            )
        )
        if not row:
            return False
        await session.delete(row)
        await session.commit()
        return True
