# openIMIS — installation native Windows

Installation d'openIMIS **release 26.10** sur Windows 11, sans Docker.
L'application est servie sur <http://localhost/>.

| Composant | Technologie | Port | Service Windows |
|---|---|---|---|
| Base de données | PostgreSQL 16 | 5432 | `postgresql-x64-16` |
| Backend | Django 4.2 + waitress | 8000 (local) | `openIMIS-Backend` |
| Passerelle + frontend | Caddy | 80 | `openIMIS-Gateway` |

Le frontend est un bundle statique : il n'a pas de service propre, c'est Caddy
qui le sert.

---

## Contenu du dossier

### `openimis-be_py/` — backend

Le cœur de l'application : l'API Django qui expose GraphQL, REST et FHIR.
Cloné depuis `github.com/openimis/openimis-be_py`, branche **`release/26.10`**.

| Chemin | Rôle |
|---|---|
| `.env` | **Configuration principale** : connexion PostgreSQL, `SECRET_KEY`, politique de mots de passe. Lu au démarrage du service. |
| `openimis.json` | Liste des 45 modules métier installés (versions épinglées sur PyPI). |
| `venv/` | Environnement Python isolé. Ne pas committer, ne pas déplacer. |
| `openIMIS/` | Le projet Django lui-même, contient `manage.py`. |
| `openIMIS/staticfiles/` | Fichiers statiques collectés (admin Django, GraphiQL), servis sous `/static/`. |
| `modules-requirements.txt` | Généré depuis `openimis.json`, utilisé par pip. |

### `openimis-fe_js/` — frontend

L'interface React. Cloné depuis `github.com/openimis/openimis-fe_js`,
branche **`release/26.10`**. Construit avec Vite.

| Chemin | Rôle |
|---|---|
| `dist/` | **Le bundle compilé, c'est lui qui est servi.** Regénéré par `npm run build`. |
| `openimis.json` | Liste des 31 modules frontend. |
| `vite.config.js` | Généré par `openimis-config-vite.js`. Définit `base: "/front/"` — d'où l'URL de l'application. |
| `src/modules.jsx` | Généré : branche les modules dans l'application. |
| `node_modules/` | Dépendances npm. |

### `openimis-fe-ajoutih_js/` — module local « Ajoutih »

Module frontend écrit sur place (il ne vient d'aucun dépôt openIMIS). Il ajoute
l'entrée de menu **Ajoutih → Add a user** et une page de création d'utilisateur
simplifiée, qui appelle la mutation `createUser` déjà exposée par le backend.
Aucun code backend n'a été ajouté.

| Chemin | Rôle |
|---|---|
| `src/index.js` | Déclare le menu, la route `ajoutih/addUser`, le reducer et les traductions. |
| `src/actions.js` | Mutation `createUser` et conversion du formulaire vers `CreateUserMutationInput`. |
| `src/reducer.js` | État `state.ajoutih` (suivi de la mutation). |
| `src/components/AjoutihForm.jsx` | Le formulaire. |
| `src/pages/AjoutihPage.jsx` | La page : envoi, journalisation, message de retour. |
| `src/translations/` | Libellés `en` et `fr`. |
| `scripts/register-menu.py` | Déclare l'entrée dans la configuration `fe-core.menus` du backend (voir plus bas). |
| `node_modules` | **Jonction** vers `openimis-fe_js/node_modules`, pour que les imports (`@openimis/fe-core`, React, MUI) se résolvent. |

Le module est consommé depuis ses sources : `openimis.json` le déclare en
`file:../openimis-fe-ajoutih_js` et `vite.config.js` l'aliase vers son `src/`.
Il n'a donc pas de build propre — un `npm run build` du frontend suffit.

### `openimis-be-ajoutih_registration_py/` et `openimis-fe-signup_js/` — inscription publique

Couple de modules locaux : un visiteur **non connecté** dépose une demande de
compte sur `/front/signup`, et un administrateur la valide depuis
**Ajoutih → Account requests**. Aucun compte n'est créé avant la validation.

Le backend est installé en mode éditable (`pip install -e`) et déclaré dans
`openimis-be_py/openimis.json` ; il ajoute la table `ajoutih_AccountRequest`.

**Seul le login `Admin` peut valider**, par défaut. Le contrôle est côté
serveur, sur le login et non sur un droit, et la liste est modifiable sans
toucher au code via `core_ModuleConfiguration` (module
`ajoutih_registration`, clé `validator_usernames`).

**Aucun mot de passe n'est stocké en attente.** Il est généré à la validation
et affiché une seule fois au validateur, qui doit le transmettre au demandeur.

Le détail de chaque module est dans son propre `README.md`.

### `database_postgresql/` — schéma de la base

Cloné depuis `github.com/openimis/database_postgresql`, branche `release/26.10`.
**Source du schéma openIMIS**, celui que les migrations Django ne créent pas.

Les scripts sont dans `database scripts/` et s'appliquent dans cet ordre :
`00_dump.sql` (tables), puis `02_aux_functions`, `03_views`, `04_functions`,
`05_stored_procs`, et enfin `demo_db.sql` pour les données de démonstration.

Conservé pour pouvoir recréer une base propre. Ne pas rejouer sur la base
actuelle : cela écraserait les données.

### `logs/` — journaux des services

`openIMIS-Backend.log` et `openIMIS-Gateway.log`, écrits par NSSM.
Rotation automatique à 10 Mo. Premier endroit à consulter si un service
ne démarre pas.

### `Caddyfile` — configuration de la passerelle

Définit le routage :

- `/api/*` → backend sur `127.0.0.1:8000`
- `/static/*` → fichiers statiques Django
- `/front/*` → bundle frontend
- le reste → redirection vers `/front/`

Après modification, recharger à chaud (aucun privilège requis) :

```powershell
caddy reload --config E:\openimis\Caddyfile
```

### `install-services.ps1` — enregistrement des services

À exécuter **une seule fois**, en administrateur. Crée les deux services via
NSSM, les configure en démarrage automatique avec leurs dépendances
(`openIMIS-Gateway` → `openIMIS-Backend` → `postgresql-x64-16`), le
redémarrage automatique en cas de plantage, et les démarre.

Relancer ce script supprime et recrée les services : c'est la marche à suivre
si un chemin ou un port change.

### `openimis-db_dkr/` et `openimis-dist_dkr/` — référence

Dépôts officiels de la distribution Docker. **Non utilisés par cette
installation.** Conservés comme référence : `openimis-dist_dkr` documente
l'architecture cible (passerelle, services, variables d'environnement) et m'a
servi à retrouver la source du schéma PostgreSQL. Supprimables sans risque.

### `ubuntu/` et `Guide.txt` — antérieurs à cette installation

`ubuntu/` contient une tentative précédente basée sur Docker Compose
(release 25.10), `Guide.txt` des notes personnelles. Ni l'un ni l'autre
n'intervient dans l'installation native.

---

## Exploitation courante

Les services sont en démarrage automatique : au quotidien, il n'y a rien à
lancer. Les commandes ci-dessous demandent un **PowerShell administrateur**,
sauf la consultation d'état.

```powershell
Get-Service postgresql-x64-16, openIMIS-Backend, openIMIS-Gateway
```

```powershell
Start-Service openIMIS-Backend, openIMIS-Gateway
```

```powershell
Stop-Service openIMIS-Gateway, openIMIS-Backend
```

L'ordre compte : la passerelle démarre après le backend et s'arrête avant lui.
Le backend met une vingtaine de secondes à répondre après son démarrage, le
temps de charger ses 45 modules — un statut `Running` immédiat ne signifie pas
que l'API est prête.

### Après une modification du `.env`

```powershell
Restart-Service openIMIS-Backend -Force
```

`-Force` est nécessaire : la passerelle dépend du backend. Même commande après
l'installation ou la modification d'un module backend.

### Après une modification du frontend

```powershell
cd E:\openimis\openimis-fe_js; npm run build
```

Caddy sert `dist/` directement, aucun redémarrage de service n'est nécessaire.

---

## Accès

Application : <http://localhost/> — compte de démonstration `Admin` / `admin123`.

Les identifiants PostgreSQL sont dans `openimis-be_py\.env`.

> Installation de démonstration exposée sur le port 80. Changer le mot de passe
> d'`Admin` avant d'y placer des données réelles, et vérifier l'exposition
> réseau de la machine.

---

## Particularités de cette installation

Quatre points à connaître avant d'y toucher — chacun correspond à un problème
rencontré et contourné.

**Branche `release/26.10`, pas `develop`.** Le clone par défaut des dépôts
openIMIS pointe sur `develop`, dont le graphe de migrations est cassé
(`contribution_plan`) et qui mélange Django 5.2 avec des modules attendant
Django 4.2. Conserver la ligne release.

**`setuptools` figé sous la version 81.** `apscheduler` importe
`pkg_resources`, supprimé au-delà. Une mise à jour de setuptools dans le venv
casserait le démarrage du backend.

**`SCHEDULER_AUTOSTART=` doit rester vide.** openIMIS lit cette variable comme
une chaîne de caractères : écrire `False` serait interprété comme vrai et le
planificateur planterait au démarrage.

**Le menu principal vient du backend, pas des modules.** `fe-core` donne la
priorité à la configuration `fe-core.menus` stockée en base : dès qu'elle
existe, les entrées de menu déclarées par les modules sont ignorées. Un module
qui ajoute une entrée doit donc aussi s'inscrire dans cette configuration —
c'est ce que fait `openimis-fe-ajoutih_js/scripts/register-menu.py`.

**`node` n'est pas dans le `PATH` de toutes les sessions.** Un `npm run build`
peut échouer sur `'"node"' n'est pas reconnu`. Préfixer le `PATH` :
`$env:Path="C:\Program Files\nodejs;$env:Path"`.

**`TMP` et `TEMP` pointent sur `E:\t`.** Les chemins de build de certains
modules dépassent la limite Windows des 260 caractères. Ces variables sont
définies dans la configuration NSSM des services, et doivent l'être aussi
manuellement avant tout `pip install` dans ce projet.
