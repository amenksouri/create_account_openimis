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

## Courriel de validation

A l'approbation d'une demande, le backend envoie au demandeur un message
contenant son nom d'utilisateur et le mot de passe temporaire. L'envoi a lieu
**apres** la creation du compte : s'il echoue, la validation reste acquise et le
validateur voit le mot de passe a l'ecran, avec un avertissement lui indiquant
de le transmettre lui-meme. La mutation `approveAccountRequest` retourne
`emailSent` a cette fin.

Le mot de passe n'apparait dans aucun journal.

### Configuration

Tout se regle dans `core_ModuleConfiguration`, module `ajoutih_registration`,
sans toucher au code (valeurs par defaut dans `apps.py`) :

| Cle | Defaut | Role |
|---|---|---|
| `send_approval_email` | `True` | Mettre `False` desactive l'envoi. |
| `approval_email_from` | `None` | Expediteur ; sinon `DEFAULT_FROM_EMAIL`. |
| `approval_email_login_url` | `None` | Lien de connexion ; sinon deduit de `FRONTEND_URL` puis `SITE_URL`. |
| `approval_email_subject` | `{en, fr}` | Sujet par langue. |
| `approval_email_body` | `{en, fr}` | Corps par langue. |

La langue retenue est celle choisie par le demandeur dans le formulaire, avec
repli sur l'anglais. Variables utilisables dans le sujet et le corps :
`{username}`, `{password}`, `{other_names}`, `{last_name}`, `{login_url}`.
Une variable inconnue est laissee telle quelle plutot que de faire echouer
l'envoi.

### Reglages SMTP

Ils ne sont pas propres au module : ce sont ceux de Django.

Sur l'installation locale, dans `openimis-be_py/.env` :

    EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
    EMAIL_HOST=smtp.exemple.org
    EMAIL_PORT=587
    EMAIL_HOST_USER=...
    EMAIL_HOST_PASSWORD=...
    EMAIL_USE_TLS=True
    DEFAULT_FROM_EMAIL=openimis@exemple.org

Sur VM1 (stack dockerise), dans `/opt/openimis/.env`. Attention : le
`compose.base.yml` officiel ne transmet au conteneur que `EMAIL_HOST`,
`EMAIL_PORT` et `EMAIL_BACKEND`. Pour un serveur SMTP authentifie, il faut
ajouter les autres variables au service, par exemple dans
`docker-compose.override.yml` :

    services:
      backend:
        environment:
          - EMAIL_HOST_USER=${EMAIL_HOST_USER}
          - EMAIL_HOST_PASSWORD=${EMAIL_HOST_PASSWORD}
          - EMAIL_USE_TLS=${EMAIL_USE_TLS}
          - DEFAULT_FROM_EMAIL=${DEFAULT_FROM_EMAIL}

Pour verifier sans serveur SMTP, le backend console affiche les messages dans
les journaux au lieu de les envoyer :

    EMAIL_BACKEND=django.core.mail.backends.console.EmailBackend
