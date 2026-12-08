"""Declare the Ajoutih entry in the backend's fe-core menu configuration.

Why this is needed: fe-core's MainMenuBar gives the backend configuration
priority over module contributions (see getMenus in MainMenuBar.jsx). As soon
as `fe-core.menus` exists in the database, the "core.MainMenu" contributions
declared by the modules are ignored. So an entry has to be added here for
Ajoutih to show up in the menu.

Run it from openimis-be_py/openIMIS with the virtualenv's python:

    ..\venv\Scripts\python.exe ..\..\openimis-fe-ajoutih_js\scripts\register-menu.py

Idempotent: running it again changes nothing.
"""

import json
import os
import sys

import django

# Python puts this script's directory first on sys.path, not the current one,
# so the openIMIS package would not be found when run from openimis-be_py/openIMIS.
sys.path.insert(0, os.getcwd())

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "openIMIS.settings")
django.setup()

from core.models import ModuleConfiguration  # noqa: E402

MENU_ID = "ajoutih.MainMenu"
MENU_ENTRY = {
    "position": 10,
    "id": MENU_ID,
    "name": "Ajoutih",
    "text": "Ajoutih",
    "icon": "PersonAdd",
    "entries": [
        {
            "position": 1,
            "icon": "PersonAdd",
            "route": "ajoutih/addUser",
        }
    ],
}


def main():
    row = ModuleConfiguration.objects.filter(module="fe-core").first()
    if row is None:
        raise SystemExit("No fe-core configuration row found.")

    config = json.loads(row.config)
    menus = config.setdefault("menus", [])

    if any(menu.get("id") == MENU_ID for menu in menus):
        print(f"{MENU_ID} is already declared, nothing to do.")
        return

    menus.append(MENU_ENTRY)
    row.config = json.dumps(config)
    row.save()
    print(f"{MENU_ID} added to the fe-core configuration.")


if __name__ == "__main__":
    main()
