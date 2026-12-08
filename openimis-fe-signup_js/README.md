# openimis-fe-signup_js

Interface de la demande d'ouverture de compte. Deux pages :

- **`/front/signup`** — publique, accessible sans session. Un visiteur y depose
  une demande. Aucun compte n'est cree a ce stade.
- **`/front/signup/requests`** — file d'attente, reservee aux utilisateurs
  connectes. Le validateur approuve (en choisissant les roles) ou refuse.

Le point d'entree est un bouton **« Create account »** ajoute sous « Forgot
password » sur l'ecran de connexion, via la contribution `core.LoginPage` de
fe-core. Sans lui, `/front/signup` ne serait atteignable qu'en tapant l'URL.

Le backend correspondant est `openimis-be-ajoutih_registration_py`. C'est lui,
et lui seul, qui decide qui a le droit de valider.

| Fichier | Role |
|---|---|
| `src/index.js` | Declare la route publique (`core.UnauthenticatedRouter`), la route privee, le menu et les traductions. |
| `src/api.js` | Appels GraphQL, en `fetch` direct (voir ci-dessous). |
| `src/pages/SignupPage.jsx` | Le formulaire public, avec sa propre mise en page. |
| `src/pages/AccountRequestsPage.jsx` | La file d'attente, par onglets de statut. |
| `src/components/ApproveDialog.jsx` | Choix des roles et affichage unique du mot de passe temporaire. |
| `src/components/RejectDialog.jsx` | Refus avec motif. |
| `src/components/SignupLink.jsx` | Le bouton « Create account » de l'ecran de connexion. |
| `scripts/register-menu.py` | Declare l'entree de menu dans la configuration `fe-core.menus` du backend. |

## Pourquoi un `fetch` direct et non le middleware redux

La page publique est rendue hors de toute session. Le middleware de `fe-core`
ajoute un jeton d'authentification et redirige vers `/login` quand le serveur
repond 401 — ce qui ferait sortir le visiteur du formulaire. Un `fetch` direct
evite ce comportement ; `/api/graphql` est `csrf_exempt`, un POST anonyme passe.
