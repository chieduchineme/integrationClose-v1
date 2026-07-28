"""Thin proxy client for api-football (v3.football.api-sports.io).

Kept server-side so the API key never reaches the browser and so we sidestep
whatever CORS policy api-football applies to their own domain.

The plan is capped at 100 requests/day, so every call in this module goes
through cache.py first: a fresh cache hit never touches the network, a cache
miss counts against the daily quota (and is refused, falling back to stale
cache if any exists, once the quota is spent).
"""
import os
from datetime import date

import httpx

import cache

API_FOOTBALL_BASE = "https://v3.football.api-sports.io"
# Prefer an env var in real deployments; falls back to the key supplied for local dev.
API_FOOTBALL_KEY = os.environ.get("API_FOOTBALL_KEY", "6c2e7bedeca9a06a6dbe5e9dc23526cf")
HEADERS = {"x-apisports-key": API_FOOTBALL_KEY}

# TTLs: squads/leagues/rosters barely change day to day, so cache aggressively
# to conserve the 100-req/day budget.
TTL_SEARCH = 24 * 3600
TTL_SQUAD = 24 * 3600
TTL_LEAGUE_TEAMS = 3 * 24 * 3600


class QuotaExceeded(Exception):
    """Raised when the daily api-football quota is spent and no cached
    (even stale) copy of the requested data exists to fall back to."""


async def _cached_get(key: str, ttl: float, path: str, params: dict) -> dict:
    fresh = cache.get_fresh(key)
    if fresh is not None:
        return fresh

    if not cache.try_reserve_call():
        stale = cache.get_stale(key)
        if stale is not None:
            return stale
        raise QuotaExceeded("Daily api-football request quota (100) is exhausted and no cached copy is available.")

    async with httpx.AsyncClient(timeout=15.0) as client:
        r = await client.get(f"{API_FOOTBALL_BASE}{path}", params=params, headers=HEADERS)
    r.raise_for_status()
    data = r.json()
    cache.set(key, data, ttl)
    return data


async def search_teams(query: str) -> list[dict]:
    key = f"search:{query.strip().lower()}"
    data = await _cached_get(key, TTL_SEARCH, "/teams", {"search": query})
    out = []
    for item in data.get("response", []):
        team = item.get("team") or {}
        out.append({
            "id": team.get("id"),
            "name": team.get("name"),
            "logo": team.get("logo"),
            "country": team.get("country"),
            "national": team.get("national", False),
        })
    return out


_POSITION_MAP = {"Goalkeeper": "GK", "Defender": "DF", "Midfielder": "MF", "Attacker": "FW"}


async def get_squad(team_id: int) -> dict:
    key = f"squad:{team_id}"
    data = await _cached_get(key, TTL_SQUAD, "/players/squads", {"team": team_id})
    resp = data.get("response") or []
    if not resp:
        return {"team": None, "players": []}
    entry = resp[0]
    team = entry.get("team") or {}
    players = [
        {
            "id": p.get("id"),
            "name": p.get("name"),
            "number": p.get("number"),
            "position": _POSITION_MAP.get(p.get("position"), p.get("position")),
            "photo": p.get("photo"),
        }
        for p in entry.get("players", [])
    ]
    return {"team": {"id": team.get("id"), "name": team.get("name"), "logo": team.get("logo")}, "players": players}


# api-football's free plan only serves seasons 2022-2024 ("Free plans do not
# have access to this season, try from 2022 to 2024" for anything newer/older).
FREE_PLAN_MIN_SEASON = 2022
FREE_PLAN_MAX_SEASON = 2024


def _clamp_to_free_plan(season: int) -> int:
    return max(FREE_PLAN_MIN_SEASON, min(FREE_PLAN_MAX_SEASON, season))


def current_club_season() -> int:
    """European club seasons are labelled by their start year and run
    roughly Aug-May, so before August we're still mostly interested in the
    season that started the previous year. Clamped to what the free plan
    actually serves."""
    today = date.today()
    season = today.year if today.month >= 8 else today.year - 1
    return _clamp_to_free_plan(season)


# Curated seed of major leagues + national-team tournaments so the first
# level of the league/team picker never has to call api-football at all —
# it's a static list. Picking one of these only spends quota once the user
# drills into it (GET /leagues/{id}/teams).
LEAGUE_SEED = [
    {"id": 39, "name": "Premier League", "country": "England", "type": "league",
     "logo": "https://media.api-sports.io/football/leagues/39.png", "season": None},
    {"id": 140, "name": "La Liga", "country": "Spain", "type": "league",
     "logo": "https://media.api-sports.io/football/leagues/140.png", "season": None},
    {"id": 135, "name": "Serie A", "country": "Italy", "type": "league",
     "logo": "https://media.api-sports.io/football/leagues/135.png", "season": None},
    {"id": 78, "name": "Bundesliga", "country": "Germany", "type": "league",
     "logo": "https://media.api-sports.io/football/leagues/78.png", "season": None},
    {"id": 61, "name": "Ligue 1", "country": "France", "type": "league",
     "logo": "https://media.api-sports.io/football/leagues/61.png", "season": None},
    {"id": 253, "name": "Major League Soccer", "country": "USA", "type": "league",
     "logo": "https://media.api-sports.io/football/leagues/253.png", "season": None},
    {"id": 1, "name": "FIFA World Cup", "country": "World", "type": "national",
     "logo": "https://media.api-sports.io/football/leagues/1.png", "season": 2022},
    {"id": 4, "name": "UEFA Euro Championship", "country": "Europe", "type": "national",
     "logo": "https://media.api-sports.io/football/leagues/4.png", "season": 2024},
    {"id": 9, "name": "Copa America", "country": "South America", "type": "national",
     "logo": "https://media.api-sports.io/football/leagues/9.png", "season": 2024},
    {"id": 6, "name": "Africa Cup of Nations", "country": "Africa", "type": "national",
     "logo": "https://media.api-sports.io/football/leagues/6.png", "season": 2023},
]


def default_season_for_league(league_id: int) -> int:
    for entry in LEAGUE_SEED:
        if entry["id"] == league_id and entry["season"]:
            return _clamp_to_free_plan(entry["season"])
    return current_club_season()


async def get_league_teams(league_id: int, season: int) -> list[dict]:
    season = _clamp_to_free_plan(season)
    key = f"league_teams:{league_id}:{season}"
    data = await _cached_get(key, TTL_LEAGUE_TEAMS, "/teams", {"league": league_id, "season": season})
    out = []
    for item in data.get("response", []):
        team = item.get("team") or {}
        out.append({
            "id": team.get("id"),
            "name": team.get("name"),
            "logo": team.get("logo"),
            "country": team.get("country"),
            "national": team.get("national", False),
        })
    return out
