# Deploiement des modules maison sur un stack openIMIS dockerise

Cible : VM1 (Debian), `/opt/openimis`, stack officiel `openimis-dist_dkr` en
26.10, images `ghcr.io/openimis/openimis-be:26.10` et `openimis-fe:26.10`.

## Pourquoi un build

Les modules openIMIS sont installes **au moment du build de l'image**, pas au
demarrage : le Dockerfile du backend lit `openimis.json`, le transforme en
`modules-requirements.txt` et fait les `pip install` ; celui du frontend
regenere `package.json`, `src/modules.jsx` et `vite.config.js` depuis le meme
fichier, puis lance `vite build`. L'image frontend publiee ne contient qu'un
bundle statique deja compile. Il n'existe donc aucun moyen d'ajouter un module
a une image existante : il faut reconstruire.

## Ce que le script fait

`build.sh` :

1. clone `openimis-be_py` et `openimis-fe_js`, figes sur les commits notes dans
   `../upstream/*.commit` ;
2. applique `../upstream/*.patch` (declaration des trois modules) ;
3. copie les modules maison dans `modules/` de chaque contexte de build ;
4. reecrit les references dans `openimis.json`, parce que celles du depot ne
   valent que pour le developpement local :

   | | Depot (dev local) | Image Docker |
   |---|---|---|
   | backend | `openimis-be-ajoutih_registration==1.0.0` (PyPI, inexistant ; en local le module est installe en `pip install -e`) | `/openimis-be/modules/openimis-be-ajoutih_registration_py` |
   | frontend | `file:../openimis-fe-ajoutih_js` (hors contexte de build) | `file:./modules/openimis-fe-ajoutih_js` |

5. construit `openimis-be:wevioo-26.10` (stage `app`) et `openimis-fe:wevioo-26.10`.

Le depot n'est pas modifie : la reecriture n'a lieu que dans la zone de build.

## Procedure

    git clone https://github.com/amenksouri/create_account_openimis.git /opt/openimis-custom
    /opt/openimis-custom/docker/build.sh

Puis basculer le stack sur les images construites :

    cp /opt/openimis-custom/docker/compose.override.yml /opt/openimis/docker-compose.override.yml
    cd /opt/openimis && docker compose up -d

Le service `migrations` tournant sur la nouvelle image, la table
`ajoutih_AccountRequest` est creee automatiquement au demarrage.

## Declarer les entrees de menu

`fe-core` donne la priorite a la configuration `fe-core.menus` stockee en base :
tant qu'elle existe, les contributions de menu des modules sont ignorees. Les
deux scripts doivent donc etre joues une fois, dans le conteneur backend. Ils
sont idempotents.

    docker compose -f /opt/openimis/docker-compose.yml cp \
      /opt/openimis-custom/openimis-fe-ajoutih_js/scripts/register-menu.py backend:/tmp/
    docker compose -f /opt/openimis/docker-compose.yml cp \
      /opt/openimis-custom/openimis-fe-signup_js/scripts/register-menu.py backend:/tmp/register-menu-signup.py
    docker compose -f /opt/openimis/docker-compose.yml exec -w /openimis-be/openIMIS backend \
      python /tmp/register-menu.py
    docker compose -f /opt/openimis/docker-compose.yml exec -w /openimis-be/openIMIS backend \
      python /tmp/register-menu-signup.py

Puis vider le cache du frontend du navigateur et recharger.

## Verification

    docker compose -f /opt/openimis/docker-compose.yml exec backend \
      python -c "import ajoutih_registration; print(ajoutih_registration.__file__)"

L'ecran de connexion doit afficher le bouton « Create account », et
`http://100.24.81.182:8088/front/signup` doit repondre sans session.

## Apres une modification d'un module

    cd /opt/openimis-custom && git pull && ./docker/build.sh
    cd /opt/openimis && docker compose up -d

## Si un patch ne s'applique plus

C'est qu'openIMIS a bouge en amont sur l'un des fichiers touches. Rejouer la
modification a la main dans la zone de build, puis regenerer le patch :

    cd /opt/openimis-build/openimis-fe_js && git diff > /opt/openimis-custom/upstream/openimis-fe_js.patch
