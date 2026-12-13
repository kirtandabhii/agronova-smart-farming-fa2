"""Usage monitoring and feedback log (SQLite + pandas).

No names, places typed by the farmer, or photos are stored: only country, topic, language,
scores, timings and the helpful yes/no rating. On Streamlit Community Cloud the file resets when the app restarts.
"""

from __future__ import annotations

import sqlite3
import time
from pathlib import Path

import pandas as pd

DB = Path(__file__).resolve().parent.parent / "data" / "usage.db"

SCHEMA = """
CREATE TABLE IF NOT EXISTS answers (
    id TEXT PRIMARY KEY, ts REAL, country TEXT, feature TEXT, lang TEXT, photo INTEGER,
    model TEXT, seconds REAL, score INTEGER, first_score INTEGER, retried INTEGER, ok INTEGER, error TEXT
);
CREATE TABLE IF NOT EXISTS feedback (
    answer_id TEXT PRIMARY KEY, ts REAL, rating INTEGER, comment TEXT
);
"""


def _conn() -> sqlite3.Connection:
    DB.parent.mkdir(parents=True, exist_ok=True)
    c = sqlite3.connect(DB)
    c.executescript(SCHEMA)
    return c


def log_answer(result: dict | None, country: str, feature: str, lang: str, photo: bool, error: str = "") -> None:
    with _conn() as c:
        if result:
            c.execute("INSERT OR REPLACE INTO answers VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)", (
                result["id"], time.time(), country, feature, lang, int(photo), result["model"], result["seconds"],
                result["score"], result["first_score"], int(result["retried"]), 1, ""))
        else:
            c.execute("INSERT INTO answers VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)", (
                f"err-{time.time():.3f}", time.time(), country, feature, lang, int(photo), "", None, None, None, 0, 0, error[:200]))


def log_feedback(answer_id: str, rating: int, comment: str = "") -> None:
    with _conn() as c:
        c.execute("INSERT OR REPLACE INTO feedback VALUES (?,?,?,?)", (answer_id, time.time(), int(rating), comment[:500]))


def stats() -> dict:
    """Aggregates for the Usage page."""
    with _conn() as c:
        a = pd.read_sql_query("SELECT * FROM answers", c)
        f = pd.read_sql_query("SELECT * FROM feedback", c)
    if a.empty:
        return {"total": 0}
    ok = a[a.ok == 1]
    merged = ok.merge(f, left_on="id", right_on="answer_id", how="left")
    rated = merged.dropna(subset=["rating"])

    def group(col):
        g = ok.groupby(col).agg(n=("id", "count"), score=("score", "mean")).reset_index()
        return [{"key": r[col], "n": int(r.n), "score": round(float(r.score), 2) if pd.notna(r.score) else None}
                for _, r in g.sort_values("n", ascending=False).iterrows()]

    recent = f.sort_values("ts", ascending=False).head(6)
    return {
        "total": int(len(a)),
        "answered": int(len(ok)),
        "errors": int((a.ok == 0).sum()),
        "avg_score": round(float(ok.score.mean()), 2) if ok.score.notna().any() else None,
        "first_try_full": round(float((ok.first_score == 6).mean() * 100)) if len(ok) else None,
        "fixed_by_retry": int(((ok.retried == 1) & (ok.score > ok.first_score)).sum()),
        "avg_seconds": round(float(ok.seconds.mean()), 1) if len(ok) else None,
        "photos": int(ok.photo.sum()),
        "rated": int(len(rated)),
        "thumbs_up": int((rated.rating == 1).sum()),
        "by_country": group("country"),
        "by_feature": group("feature"),
        "by_lang": group("lang"),
        "comments": [{"rating": int(r.rating), "comment": r.comment, "ts": float(r.ts)}
                     for _, r in recent.iterrows() if r.comment],
        "rows": a.sort_values("ts", ascending=False).head(200).astype(object).where(lambda d: d.notna(), "").to_dict(orient="records"),
    }
