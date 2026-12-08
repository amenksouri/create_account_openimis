# openimis-fe-ajoutih_js

Module frontend openIMIS **Ajoutih** : ajout d'utilisateurs par un formulaire unique.

Il ajoute une entree « Ajoutih » dans le menu principal, avec une page
`/front/ajoutih/addUser` qui cree un utilisateur interactif via la mutation
`createUser` deja exposee par le backend `openimis-be-core`. Aucun code backend
n'est ajoute.

## Arborescence

| Fichier | Role |
|---|---|
| `src/index.js` | Point d'entree. Declare le menu, la route, le reducer et les traductions. |
| `src/constants.js` | Droit `121702` (`user.create`), type d'utilisateur, etat initial du formulaire. |
| `src/actions.js` | Mutation `createUser` et conversion formulaire -> `CreateUserMutationInput`. |
| `src/reducer.js` | Etat `state.ajoutih` : suivi de la mutation. |
| `src/components/AjoutihForm.jsx` | Le formulaire. |
| `src/pages/AjoutihPage.jsx` | La page : dispatch, journalisation, message de retour. |
| `src/translations/` | Libelles `en` et `fr`. |

## Installation

Le module est consomme en local : `openimis.json` du frontend le declare avec
`"npm": "@openimis/fe-ajoutih@file:../openimis-fe-ajoutih_js"`, et vite.config.js
l'alias vers `src/`. Il n'a donc pas d'etape de build propre.
