# Modifications des depots openIMIS amont

Ces deux depots ne sont pas versionnes ici : ils sont clones depuis GitHub puis
corriges par les patches de ce dossier. Chaque `.commit` note le commit amont
sur lequel le patch correspondant a ete produit.

| Patch | Depot | Fichiers touches |
|---|---|---|
| `openimis-be_py.patch` | https://github.com/openimis/openimis-be_py | `openimis.json` (ajout du module `ajoutih_registration`) |
| `openimis-fe_js.patch` | https://github.com/openimis/openimis-fe_js | `openimis.json`, `package.json`, `src/modules.jsx`, `vite.config.js` (declaration et alias des modules `fe-ajoutih` et `fe-signup`) |

## Appliquer

    git clone https://github.com/openimis/openimis-be_py.git
    cd openimis-be_py
    git checkout $(cat ../upstream/openimis-be_py.commit)
    git apply ../upstream/openimis-be_py.patch

Idem pour `openimis-fe_js`.

## Regenerer apres une modification locale

    cd openimis-be_py && git diff > ../upstream/openimis-be_py.patch

Si un patch ne s'applique plus apres une montee de version openIMIS, c'est
qu'un des fichiers ci-dessus a bouge en amont : rejouer la modification a la
main, puis regenerer le patch.
