#!/usr/bin/env bash
#
# Construit les images openIMIS 26.10 incluant les modules maison, pour le
# deploiement Docker de VM1.
#
# Le stack officiel tire des images prebaties (ghcr.io/openimis/openimis-be,
# openimis-fe). Les modules etant installes au build, il faut reconstruire ces
# deux images avec nos modules dans le contexte.
#
# Usage :   ./docker/build.sh [repertoire-de-travail]
# Defaut :  /opt/openimis-build
#
set -euo pipefail

CUSTOM_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WORK="${1:-/opt/openimis-build}"
TAG="wevioo-26.10"

BE_COMMIT="$(cat "$CUSTOM_DIR/upstream/openimis-be_py.commit")"
FE_COMMIT="$(cat "$CUSTOM_DIR/upstream/openimis-fe_js.commit")"

echo "==> Modules maison : $CUSTOM_DIR"
echo "==> Zone de build  : $WORK"
mkdir -p "$WORK"

# --------------------------------------------------------------------------
# 1. Sources amont, figees sur les commits contre lesquels les patches ont ete
#    produits. Un clone complet est necessaire : un clone superficiel ne
#    contiendrait pas forcement le commit vise.
# --------------------------------------------------------------------------
prepare_upstream() {
  local repo="$1" commit="$2" patch="$3"
  if [ ! -d "$WORK/$repo/.git" ]; then
    echo "==> Clone de $repo"
    git clone "https://github.com/openimis/$repo.git" "$WORK/$repo"
  fi
  cd "$WORK/$repo"
  git fetch --all --tags --quiet
  git checkout --quiet --force "$commit"
  git clean -fdq -e modules
  echo "==> Application de $patch"
  git apply --ignore-whitespace "$CUSTOM_DIR/upstream/$patch"
}

prepare_upstream openimis-be_py "$BE_COMMIT" openimis-be_py.patch
prepare_upstream openimis-fe_js "$FE_COMMIT" openimis-fe_js.patch

# --------------------------------------------------------------------------
# 2. Vendoring : les Dockerfile font `COPY . /openimis-be` et `COPY ./ /openimis-fe_js`,
#    donc tout ce qui doit etre installe doit se trouver DANS le contexte de
#    build. Les references `../` et `==1.0.0` du depot ne valent que pour le
#    developpement local ; on les reecrit ici.
# --------------------------------------------------------------------------
echo "==> Copie des modules dans les contextes de build"

rm -rf "$WORK/openimis-be_py/modules" "$WORK/openimis-fe_js/modules"
mkdir -p "$WORK/openimis-be_py/modules" "$WORK/openimis-fe_js/modules"

cp -r "$CUSTOM_DIR/openimis-be-ajoutih_registration_py" "$WORK/openimis-be_py/modules/"
rm -rf "$WORK/openimis-be_py/modules/openimis-be-ajoutih_registration_py/"*.egg-info

for m in openimis-fe-ajoutih_js openimis-fe-signup_js; do
  cp -r "$CUSTOM_DIR/$m" "$WORK/openimis-fe_js/modules/"
  rm -rf "$WORK/openimis-fe_js/modules/$m/node_modules"
done

echo "==> Reecriture des references de modules"

# Backend : le chemin est resolu dans l'image, pas sur l'hote.
python3 - "$WORK/openimis-be_py/openimis.json" <<'PY'
import json, sys
path = sys.argv[1]
with open(path, encoding="utf-8") as f:
    conf = json.load(f)
for module in conf["modules"]:
    if module["name"] == "ajoutih_registration":
        module["pip"] = "/openimis-be/modules/openimis-be-ajoutih_registration_py"
with open(path, "w", encoding="utf-8") as f:
    json.dump(conf, f, indent=2)
    f.write("\n")
PY

# Frontend : chemin relatif au package.json, soit la racine du contexte.
python3 - "$WORK/openimis-fe_js/openimis.json" <<'PY'
import json, sys
path = sys.argv[1]
REWRITE = {
    "@openimis/fe-ajoutih": "@openimis/fe-ajoutih@file:./modules/openimis-fe-ajoutih_js",
    "@openimis/fe-signup": "@openimis/fe-signup@file:./modules/openimis-fe-signup_js",
}
with open(path, encoding="utf-8") as f:
    conf = json.load(f)
for module in conf["modules"]:
    for prefix, value in REWRITE.items():
        if module.get("npm", "").startswith(prefix + "@"):
            module["npm"] = value
with open(path, "w", encoding="utf-8") as f:
    json.dump(conf, f, indent=2)
    f.write("\n")
PY

grep -n 'ajoutih\|signup' "$WORK/openimis-be_py/openimis.json" "$WORK/openimis-fe_js/openimis.json"

# --------------------------------------------------------------------------
# 3. Construction. Le stage `app` du backend est celui qui pre-installe les
#    modules et collecte les fichiers statiques : c'est l'equivalent de
#    l'image publiee.
# --------------------------------------------------------------------------
echo "==> Build backend (long : installation de 45 modules)"
docker build \
  --target app \
  --build-arg DB_DEFAULT=postgresql \
  -t "openimis-be:$TAG" \
  "$WORK/openimis-be_py"

echo "==> Build frontend (long : npm install + vite build)"
docker build \
  -t "openimis-fe:$TAG" \
  "$WORK/openimis-fe_js"

echo
echo "Images construites :"
docker images --format '  {{.Repository}}:{{.Tag}}  {{.Size}}' | grep "$TAG"
echo
echo "Etape suivante : copier docker/compose.override.yml dans /opt/openimis/"
echo "sous le nom docker-compose.override.yml, puis relancer le stack."
