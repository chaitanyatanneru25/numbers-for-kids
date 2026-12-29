"""
What turns the website into an installable app: the manifest (name and icons), the list
of files to keep on the device, and a store of ready-made questions for playing offline.
"""

import hashlib
import json
import os
from typing import Any, Dict, List

from branding import APP_NAME, APP_DESCRIPTION, THEME_COLOR, BACKGROUND_COLOR
from generator import MathProblemGenerator, LEVELS, LEVEL_LABELS, OPERATIONS, OP_SYMBOLS
from levels import AdventureGenerator, GROUPS, LEVELS_LIST, WORLDS, public_level

ROOT = os.path.dirname(os.path.abspath(__file__))
PLAYS_PER_LEVEL = 12
PROBLEMS_PER_KIND = 150


def manifest() -> Dict[str, Any]:
    def icon(name: str, sizes: str, purpose: str = "any") -> Dict[str, str]:
        return {"src": f"static/icons/{name}", "sizes": sizes, "type": "image/png", "purpose": purpose}

    return {
        "name": APP_NAME,
        "short_name": APP_NAME,
        "description": APP_DESCRIPTION,
        "id": "./",
        "start_url": "./",
        "scope": "./",
        "display": "standalone",
        "theme_color": THEME_COLOR,
        "background_color": BACKGROUND_COLOR,
        "categories": ["education", "games", "kids"],
        "icons": [
            icon("icon-192.png", "192x192"),
            icon("icon-512.png", "512x512"),
            icon("icon-maskable-512.png", "512x512", "maskable"),
        ],
    }


def static_files() -> List[str]:
    found = []
    for folder, _, names in os.walk(os.path.join(ROOT, "static")):
        for name in names:
            path = os.path.relpath(os.path.join(folder, name), ROOT)
            found.append(path.replace(os.sep, "/"))
    return sorted(found)


def version() -> str:
    """Changes whenever any file of the app changes, so devices fetch the new one."""
    digest = hashlib.sha256()
    sources = [name for name in sorted(os.listdir(ROOT)) if name.endswith(".py")]
    for path in static_files() + ["templates/index.html", "templates/sw.js"] + sources:
        with open(os.path.join(ROOT, path), "rb") as f:
            digest.update(f.read())
    return digest.hexdigest()[:12]


def offline_data() -> str:
    """Ready-made questions, as JSON, for when the Python program is not running."""
    adventure = AdventureGenerator()
    problems = MathProblemGenerator()

    def some_problems(level: str, operation: str) -> List[Dict[str, Any]]:
        unique = {}
        for _ in range(PROBLEMS_PER_KIND):
            problem = problems.generate_single_problem(level, operation)
            unique[problem["question_text"]] = problem
        return list(unique.values())

    return json.dumps({
        "map": {"groups": GROUPS, "worlds": WORLDS, "levels": [public_level(level) for level in LEVELS_LIST]},
        "plays": {
            level["id"]: [adventure.generate_level(level["id"]) for _ in range(PLAYS_PER_LEVEL)]
            for level in LEVELS_LIST
        },
        "problems": {level: {op: some_problems(level, op) for op in OPERATIONS} for level in LEVELS},
        "level_labels": LEVEL_LABELS,
        "symbols": OP_SYMBOLS,
    }, ensure_ascii=False, separators=(",", ":"))
