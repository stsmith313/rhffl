#!/usr/bin/env python3
"""Refresh static RHFL league snapshots from ESPN for GitHub Pages."""

from __future__ import annotations

import json
import os
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

LEAGUE_ID = "467985"
CURRENT_SEASON = int(os.environ.get("RHFL_SEASON", "2026"))
HISTORICAL_SEASONS = range(2019, CURRENT_SEASON)
OUTPUT_DIR = Path("data/espn")

CURRENT_VIEWS = (
    "mSettings",
    "mTeam",
    "modular",
    "mNav",
    "mStandings",
    "mDraftDetail",
    "mMatchupScore",
)
HISTORICAL_VIEWS = ("mSettings", "mTeam", "mMatchupScore")


def now_utc() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")


def canonical_json(value: dict) -> str:
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False)


def fetch_season(
    year: int,
    views: tuple[str, ...],
    extra_params: tuple[tuple[str, str], ...] = (),
) -> dict:
    query = urlencode([("view", view) for view in views] + list(extra_params))
    url = (
        "https://lm-api-reads.fantasy.espn.com/apis/v3/games/ffl/"
        f"seasons/{year}/segments/0/leagues/{LEAGUE_ID}?{query}"
    )
    request = Request(
        url,
        headers={
            "Accept": "application/json",
            "User-Agent": "RHFL-GitHub-Pages-Cache/1.0",
        },
    )

    for attempt in range(4):
        try:
            with urlopen(request, timeout=30) as response:
                payload = json.loads(response.read().decode("utf-8"))

            if not isinstance(payload, dict):
                raise ValueError(f"ESPN returned an unexpected response for {year}.")
            if not isinstance(payload.get("teams"), list):
                raise ValueError(f"ESPN response for {year} did not include teams.")
            if not isinstance(payload.get("schedule"), list):
                raise ValueError(f"ESPN response for {year} did not include a schedule.")
            return payload

        except HTTPError as error:
            retryable = error.code in (403, 429, 500, 502, 503, 504)
            if not retryable or attempt == 3:
                raise
            delay = min(3 * (2 ** attempt), 18)
            print(f"ESPN returned HTTP {error.code}; retrying in {delay}s.")
            time.sleep(delay)

        except (URLError, TimeoutError) as error:
            if attempt == 3:
                raise
            delay = min(3 * (2 ** attempt), 18)
            print(f"ESPN request failed ({error}); retrying in {delay}s.")
            time.sleep(delay)

    raise RuntimeError(f"Could not fetch ESPN season {year}.")


def write_if_changed(year: int, payload: dict) -> bool:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    destination = OUTPUT_DIR / f"season-{year}.json"
    old_payload = None

    if destination.exists():
        try:
            old_payload = json.loads(destination.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            old_payload = None

    comparable_old = (
        {key: value for key, value in old_payload.items() if key != "_rhflCacheUpdatedAt"}
        if isinstance(old_payload, dict)
        else None
    )

    if comparable_old is not None and canonical_json(comparable_old) == canonical_json(payload):
        print(f"Season {year}: unchanged; keeping the existing cache timestamp.")
        return False

    payload["_rhflCacheUpdatedAt"] = now_utc()
    destination.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"Season {year}: cache updated ({destination.stat().st_size:,} bytes).")
    return True



def compact_side(side: dict | None) -> dict | None:
    if not isinstance(side, dict):
        return None

    compact = {
        "teamId": side.get("teamId"),
        "totalPoints": side.get("totalPoints"),
    }

    roster = side.get("rosterForCurrentScoringPeriod")
    if isinstance(roster, dict):
        compact["rosterForCurrentScoringPeriod"] = {
            "appliedStatTotal": roster.get("appliedStatTotal")
        }

    return compact


def compact_payload(payload: dict) -> dict:
    """Keep only fields consumed by the RHFL website."""
    teams = []
    for team in payload.get("teams", []):
        record = team.get("record") if isinstance(team.get("record"), dict) else {}
        overall = record.get("overall") if isinstance(record.get("overall"), dict) else {}
        teams.append({
            "id": team.get("id"),
            "name": team.get("name"),
            "nickname": team.get("nickname"),
            "location": team.get("location"),
            "owners": team.get("owners") or [],
            "divisionId": team.get("divisionId"),
            "record": {
                "overall": {
                    key: overall.get(key)
                    for key in ("wins", "losses", "ties", "pointsFor", "pointsAgainst")
                    if key in overall
                }
            }
        })

    members = [
        {
            key: member.get(key)
            for key in ("id", "firstName", "lastName")
            if key in member
        }
        for member in payload.get("members", [])
        if isinstance(member, dict)
    ]

    schedule = []
    for matchup in payload.get("schedule", []):
        if not isinstance(matchup, dict):
            continue
        schedule.append({
            "id": matchup.get("id"),
            "matchupPeriodId": matchup.get("matchupPeriodId"),
            "playoffTierType": matchup.get("playoffTierType"),
            "winner": matchup.get("winner"),
            "home": compact_side(matchup.get("home")),
            "away": compact_side(matchup.get("away")),
        })

    draft_detail = payload.get("draftDetail") or {}
    draft_picks = [
        {
            key: pick.get(key)
            for key in ("roundId", "roundPickNumber", "teamId")
            if key in pick
        }
        for pick in draft_detail.get("picks", [])
        if isinstance(pick, dict) and pick.get("roundId") == 1
    ]

    return {
        "seasonId": payload.get("seasonId"),
        "scoringPeriodId": payload.get("scoringPeriodId"),
        "teams": teams,
        "members": members,
        "schedule": schedule,
        "draftDetail": {"picks": draft_picks},
    }


def main() -> int:
    # Current season: required. Keep the prior cache intact if ESPN is unavailable.
    current = fetch_season(CURRENT_SEASON, CURRENT_VIEWS)

    # ESPN's matchup-score view has final totals for the full season. Overlay the
    # active scoring period from mMatchup so in-progress live scores remain current.
    current_week = int(current.get("scoringPeriodId") or 15)
    live_week = fetch_season(
        CURRENT_SEASON,
        ("mMatchup", "mTeam"),
        (("scoringPeriodId", str(current_week)),),
    )
    live_matchups = {
        (
            item.get("matchupPeriodId"),
            (item.get("home") or {}).get("teamId"),
            (item.get("away") or {}).get("teamId"),
        ): item
        for item in live_week.get("schedule", [])
    }
    merged = []
    for item in current.get("schedule", []):
        if int(item.get("matchupPeriodId") or 0) == current_week:
            key = (
                item.get("matchupPeriodId"),
                (item.get("home") or {}).get("teamId"),
                (item.get("away") or {}).get("teamId"),
            )
            live_item = live_matchups.get(key)
            if live_item:
                item = dict(item)
                item["home"] = live_item.get("home", item.get("home"))
                item["away"] = live_item.get("away", item.get("away"))
        merged.append(item)
    current["schedule"] = merged
    write_if_changed(CURRENT_SEASON, compact_payload(current))

    # Historical brackets are effectively static, so fetch each season only once.
    for year in HISTORICAL_SEASONS:
        destination = OUTPUT_DIR / f"season-{year}.json"
        if destination.exists():
            try:
                existing = json.loads(destination.read_text(encoding="utf-8"))
                write_if_changed(year, compact_payload(existing))
            except Exception as error:
                print(f"::warning::Could not compact historical cache for {year}: {error}")
            continue
        try:
            time.sleep(1.5)
            historical = fetch_season(year, HISTORICAL_VIEWS)
            write_if_changed(year, compact_payload(historical))
        except Exception as error:  # One old season should not block the current cache.
            print(f"::warning::Could not create historical cache for {year}: {error}")

    cached = sorted(p.name for p in OUTPUT_DIR.glob("season-*.json"))
    print("Available snapshots: " + ", ".join(cached))
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:
        print(f"::error::ESPN cache refresh failed: {error}", file=sys.stderr)
        raise SystemExit(1)
