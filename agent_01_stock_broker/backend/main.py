from __future__ import annotations

import logging
import sys
from contextlib import asynccontextmanager
from pathlib import Path

from apscheduler.schedulers.background import BackgroundScheduler
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from config import settings
from database import Base, SessionLocal, engine

# Configure root logger
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)],
)
logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Startup helpers
# ---------------------------------------------------------------------------


def _create_tables() -> None:
    """Create all database tables if they don't exist."""
    # Import models to register them with Base metadata
    import models  # noqa: F401

    Base.metadata.create_all(bind=engine)
    logger.info("Database tables ensured")


def _init_user_profile() -> None:
    """Seed a default UserProfile if none exists."""
    from models.user import UserProfile

    db = SessionLocal()
    try:
        if db.query(UserProfile).count() == 0:
            profile = UserProfile()
            db.add(profile)
            db.commit()
            logger.info("Default UserProfile created")
    except Exception as exc:
        db.rollback()
        logger.error("Failed to init UserProfile: %s", exc)
    finally:
        db.close()


def _seed_default_watchlist() -> None:
    """Seed 20 default watchlist stocks from US universe if watchlist is empty."""
    from models.watchlist import WatchlistEntry
    from services.data.universe import get_us_universe

    db = SessionLocal()
    try:
        if db.query(WatchlistEntry).count() == 0:
            universe = get_us_universe()
            seed_tickers = universe[:20]
            for ticker in seed_tickers:
                entry = WatchlistEntry(
                    ticker=ticker,
                    name=ticker,
                    exchange="US",
                    trigger_strategy="initial_seed",
                    notes="Seeded at startup",
                    is_active=True,
                )
                db.add(entry)
            db.commit()
            logger.info("Seeded %d default watchlist entries", len(seed_tickers))
    except Exception as exc:
        db.rollback()
        logger.error("Failed to seed watchlist: %s", exc)
    finally:
        db.close()


def _run_nightly_job() -> None:
    """Wrapper for the nightly refresh — creates its own DB session."""
    from jobs.nightly_refresh import run_nightly_refresh

    db = SessionLocal()
    try:
        run_nightly_refresh(db)
    except Exception as exc:
        logger.error("Nightly refresh job error: %s", exc)
    finally:
        db.close()


def _run_dividend_job() -> None:
    """Wrapper for the weekly dividend calendar job."""
    from jobs.dividend_calendar import refresh_dividend_events

    db = SessionLocal()
    try:
        refresh_dividend_events(db)
    except Exception as exc:
        logger.error("Dividend calendar job error: %s", exc)
    finally:
        db.close()


# ---------------------------------------------------------------------------
# Scheduler
# ---------------------------------------------------------------------------

_scheduler = BackgroundScheduler(timezone="Asia/Kuala_Lumpur")


def _start_scheduler() -> None:
    _scheduler.add_job(
        _run_nightly_job,
        trigger="cron",
        hour=settings.NIGHTLY_RUN_HOUR,
        minute=0,
        id="nightly_refresh",
        replace_existing=True,
    )
    _scheduler.add_job(
        _run_dividend_job,
        trigger="cron",
        day_of_week="sun",
        hour=8,
        minute=0,
        id="dividend_calendar",
        replace_existing=True,
    )
    _scheduler.start()
    logger.info(
        "Scheduler started — nightly at %02d:00 MYT, dividend calendar on Sundays 08:00 MYT",
        settings.NIGHTLY_RUN_HOUR,
    )


# ---------------------------------------------------------------------------
# FastAPI lifespan
# ---------------------------------------------------------------------------


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info("Starting Stock Intelligence Assistant backend ...")
    _create_tables()
    _init_user_profile()
    _seed_default_watchlist()
    _start_scheduler()
    logger.info("Backend ready")
    yield
    # Shutdown
    _scheduler.shutdown(wait=False)
    logger.info("Scheduler shut down")


# ---------------------------------------------------------------------------
# FastAPI app
# ---------------------------------------------------------------------------

app = FastAPI(
    title="Stock Intelligence Assistant",
    description="Phase 1 — personal wealth-building stock intelligence tool",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------

from routers.home import router as home_router
from routers.ideas import router as ideas_router
from routers.planner import router as planner_router
from routers.portfolio import router as portfolio_router
from routers.setup import router as setup_router
from routers.stocks import router as stocks_router
from routers.trade import router as trade_router
from routers.watchlist import router as watchlist_router

API_PREFIX = "/api"

app.include_router(stocks_router, prefix=API_PREFIX)
app.include_router(setup_router, prefix=API_PREFIX)
app.include_router(home_router, prefix=API_PREFIX)
app.include_router(ideas_router, prefix=API_PREFIX)
app.include_router(portfolio_router, prefix=API_PREFIX)
app.include_router(watchlist_router, prefix=API_PREFIX)
app.include_router(planner_router, prefix=API_PREFIX)
app.include_router(trade_router, prefix=API_PREFIX)


@app.get("/api/health")
async def health_check() -> dict:
    return {"status": "ok", "version": "1.0.0"}


# ---------------------------------------------------------------------------
# Frontend static files (production mode)
# ---------------------------------------------------------------------------

_frontend_dist = Path(__file__).resolve().parent.parent / "frontend" / "dist"
if _frontend_dist.exists():
    app.mount("/", StaticFiles(directory=str(_frontend_dist), html=True), name="frontend")
    logger.info("Serving frontend from %s", _frontend_dist)
else:
    logger.info(
        "Frontend dist not found at %s — running in API-only / dev mode", _frontend_dist
    )


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        reload_dirs=[str(Path(__file__).resolve().parent)],
    )
