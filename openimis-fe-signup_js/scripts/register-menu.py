"""Ajoute l'entree « Demandes d'inscription » au menu principal.

fe-core donne la priorite a la configuration `fe-core.menus` stockee en base :
tant qu'elle existe, les contributions de menu declarees par les modules sont
ignorees. Il faut donc declarer la route ici.

Le script reutilise le menu « Ajoutih » cree par le module openimis-fe-ajoutih_js
s'il est deja present, et le cree sinon.

A lancer depuis openimis-be_py/openIMIS avec le python du virtualenv :

    ..\venv\Scripts\python.exe ..\..\openimis-fe-signup_js\scripts\register-menu.py

Idempotent.
"""

import json
import os
import sys

import django

# Python place le dossier du script en tete de sys.path, pas le dossier courant.
sys.path.insert(0, os.getcwd())

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "openIMIS.settings")
django.setup()

from core.models import ModuleConfiguration  # noqa: E402

MENU_ID = "ajoutih.MainMenu"
ROUTE = "signup/requests"

MENU_ENTRY = {
    "position": 10,
    "id": MENU_ID,
    "name": "Ajoutih",
    "text": "Ajoutih",
    "icon": "PersonAdd",
    "entries": [],
}

ROUTE_ENTRY = {
    "position": 2,
    "icon": "HowToReg",
    "route": ROUTE,
}


def main():
    row = ModuleConfiguration.objects.filter(module="fe-core").first()
    if row is None:
        raise SystemExit("Aucune configuration fe-core trouvee.")

    config = json.loads(row.config)
    menus = config.setdefault("menus", [])

    menu = next((m for m in menus if m.get("id") == MENU_ID), None)
    if menu is None:
        menu = dict(MENU_ENTRY)
        menus.append(menu)
        print(f"Menu {MENU_ID} cree.")

    entries = menu.setdefault("entries", [])
    if any(entry.get("route") == ROUTE for entry in entries):
        print(f"La route {ROUTE} est deja declaree, rien a faire.")
        return

    entries.append(ROUTE_ENTRY)
    row.config = json.dumps(config)
    row.save()
    print(f"Route {ROUTE} ajoutee au menu {MENU_ID}.")


if __name__ == "__main__":
    main()
