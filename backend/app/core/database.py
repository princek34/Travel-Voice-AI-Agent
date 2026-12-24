from __future__ import annotations

from typing import AsyncGenerator
from sqlalchemy import text
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase
from backend.app.core.config import settings
from backend.app.core.logging import logger


class Base(DeclarativeBase):
    """
    SQLAlchemy Declarative Base for all application models.
    """
    pass


# Global Async Engine
engine: AsyncEngine = create_async_engine(
    settings.DATABASE_URL,
    echo=settings.DEBUG and False,
    future=True,
    pool_pre_ping=True,
)

# Async Session Factory
async_session_factory = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False,
)


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """
    FastAPI dependency yielding an async database session per request.
    """
    async with async_session_factory() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


def _ensure_sqlite_columns(sync_conn) -> None:
    """
    Lightweight SQLite schema sync: adds any columns defined on SQLAlchemy models
    that are missing from existing tables (e.g., upgraded local .db files).
    """
    dialect = sync_conn.dialect
    if dialect.name != "sqlite":
        return

    for table_name, table in Base.metadata.tables.items():
        rows = sync_conn.execute(text(f'PRAGMA table_info("{table_name}")')).fetchall()
        if not rows:
            continue
        existing_cols = {row[1] for row in rows}
        for col in table.columns:
            if col.name in existing_cols:
                continue
            col_type = col.type.compile(dialect=dialect)
            default_clause = ""
            if col.default is not None and col.default.is_scalar:
                val = col.default.arg
                if isinstance(val, bool):
                    default_clause = f" DEFAULT {1 if val else 0}"
                elif isinstance(val, (int, float)):
                    default_clause = f" DEFAULT {val}"
                elif isinstance(val, str):
                    escaped = val.replace("'", "''")
                    default_clause = f" DEFAULT '{escaped}'"
            elif not col.nullable:
                # SQLite requires a constant default when adding a NOT NULL column
                if col_type.upper().startswith(("BOOL", "INT")):
                    default_clause = " DEFAULT 0"
                elif col_type.upper().startswith(("FLOAT", "REAL", "NUMERIC")):
                    default_clause = " DEFAULT 0.0"
                else:
                    default_clause = " DEFAULT ''"
            not_null_clause = " NOT NULL" if not col.nullable else ""
            sync_conn.execute(
                text(
                    f'ALTER TABLE "{table_name}" '
                    f'ADD COLUMN "{col.name}" {col_type}{not_null_clause}{default_clause}'
                )
            )
            logger.info(f"Migrated SQLite table '{table_name}': added missing column '{col.name}'.")


async def init_db() -> None:
    """
    Creates database tables if they do not exist and syncs missing SQLite columns.
    Called on application startup.
    """
    # Import all models to register them on Base.metadata
    import backend.app.models  # noqa: F401

    try:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
            await conn.run_sync(_ensure_sqlite_columns)
        logger.info("Database tables verified and initialized successfully.")
    except Exception as e:
        logger.error(f"Database initialization error: {e}", exc_info=True)
        raise
