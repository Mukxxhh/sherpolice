"""RBAC: 16 ranks (master prompt Section 5)."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Iterable


@dataclass(frozen=True)
class RankInfo:
    code: str
    level: int
    scope: str


RANKS: dict[str, RankInfo] = {
    "DGP": RankInfo("DGP", 16, "STATE"),
    "ADGP": RankInfo("ADGP", 15, "STATE"),
    "IG": RankInfo("IG", 14, "RANGE"),
    "DIG": RankInfo("DIG", 13, "MULTI_DISTRICT"),
    "CP": RankInfo("CP", 12, "COMMISSIONERATE"),
    "SP": RankInfo("SP", 11, "DISTRICT"),
    "SSP": RankInfo("SSP", 11, "DISTRICT"),
    "DCP": RankInfo("DCP", 10, "DIVISION"),
    "ASP": RankInfo("ASP", 9, "SUBDIVISION"),
    "ACP": RankInfo("ACP", 9, "SUBDIVISION"),
    "DSP": RankInfo("DSP", 8, "CIRCLE"),
    "INSPECTOR": RankInfo("INSPECTOR", 7, "STATION"),
    "SI": RankInfo("SI", 6, "ASSIGNED_CASES"),
    "ASI": RankInfo("ASI", 5, "ASSIGNED_CASES"),
    "HC": RankInfo("HC", 4, "ASSIGNED_TASKS"),
    "PC": RankInfo("PC", 3, "OWN_DUTIES"),
    "WRITER": RankInfo("WRITER", 2, "FIR_AND_DOCS"),
}


def normalize_rank(rank: str) -> str:
    r = rank.strip().upper().replace(" ", "_")
    aliases = {"SHO": "INSPECTOR"}
    return aliases.get(r, r)


def rank_level(rank: str) -> int:
    code = normalize_rank(rank)
    if code not in RANKS:
        return 0
    return RANKS[code].level


def require_min_rank(user_rank: str, min_codes: Iterable[str]) -> bool:
    level = rank_level(user_rank)
    needed = max(rank_level(c) for c in min_codes)
    return level >= needed
