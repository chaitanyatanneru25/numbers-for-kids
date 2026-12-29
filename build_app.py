"""
Builds a copy of the app that needs no Python to run, into the dist/ folder.
Put that folder on any website host (over https) to install the app on phones and tablets.

    python build_app.py
"""

import json
import os
import shutil

from flask import render_template

import app_shell
from app import app, render_service_worker

DIST = os.path.join(app_shell.ROOT, "dist")


def build() -> str:
    shutil.rmtree(DIST, ignore_errors=True)
    shutil.copytree(os.path.join(app_shell.ROOT, "static"), os.path.join(DIST, "static"))
    with app.test_request_context():
        files = {
            "index.html": render_template("index.html", standalone=True),
            "sw.js": render_service_worker(),
            "manifest.webmanifest": json.dumps(app_shell.manifest(), indent=2),
            "app-data.json": app_shell.offline_data(),
        }
    for name, text in files.items():
        with open(os.path.join(DIST, name), "w", encoding="utf-8") as f:
            f.write(text)
    return DIST


if __name__ == "__main__":
    print(f"App built in {build()}")
