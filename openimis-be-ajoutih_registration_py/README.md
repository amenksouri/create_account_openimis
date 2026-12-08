# openimis-be-ajoutih_registration

Module backend openIMIS : demandes d'ouverture de compte deposees par des
visiteurs non connectes, validees par un administrateur.

## Modele

Une seule table, `ajoutih_AccountRequest` : le nom d'utilisateur souhaite, le
nom, le prenom, le courriel, le telephone, la langue, le motif, le statut
(`PENDING` / `APPROVED` / `REJECTED`), qui a statue et quand, le motif de refus,
et le compte cree le cas echeant.

**Aucun mot de passe n'y est stocke.** Il est genere au moment de la validation
et retourne une seule fois au validateur. C'est delibere : openIMIS ne permet
pas de reinjecter un hash, donc conserver le mot de passe choisi par le
demandeur obligerait a le garder en clair en attente de validation.

## GraphQL

| Operation | Acces |
|---|---|
| `createAccountRequest` | **Anonyme.** Depose une demande. |
| `accountRequests(status)` | Retourne la liste aux validateurs, une liste vide aux autres. |
| `isAccountRequestValidator` | Permet a l'interface de savoir s'il faut afficher les boutons. |
| `approveAccountRequest(id, roles)` | Validateurs. Cree le compte, retourne le mot de passe temporaire. |
| `rejectAccountRequest(id, reason)` | Validateurs. |

## Qui peut valider

`AjoutihRegistrationConfig.validator_usernames`, par defaut `["Admin"]`. Le
controle porte sur le **login**, pas sur un droit : un droit comme `user.create`
(121702) peut etre accorde a un role entier, ce qui ne repondrait pas a la
demande « seul Admin valide ».

La liste est surchargeable sans toucher au code, via une ligne `module =
'ajoutih_registration'` dans la table `core_ModuleConfiguration`.

Le droit `121702` sert uniquement, cote frontend, a afficher l'entree de menu.
Il n'autorise rien : un utilisateur qui l'a mais n'est pas dans
`validator_usernames` voit la file d'attente sans pouvoir statuer.

## Controles cote serveur

- Nom d'utilisateur deja pris ou deja demande : refus avec un message
  identique dans les deux cas, pour que le formulaire ne serve pas d'oracle a
  noms de comptes existants.
- Courriel valide (regex HTML5, celle de `core`).
- Plafond de demandes en attente (`max_pending_requests`, 200 par defaut)
  contre le remplissage automatique.
- Mot de passe temporaire conforme a la politique de `core` : majuscule,
  minuscule, chiffre et symbole garantis.

## Installation

```
pip install -e openimis-be-ajoutih_registration_py
python manage.py migrate ajoutih_registration
```

puis ajouter `{"name": "ajoutih_registration", ...}` a `openimis-be_py/openimis.json`
et redemarrer le service backend.
