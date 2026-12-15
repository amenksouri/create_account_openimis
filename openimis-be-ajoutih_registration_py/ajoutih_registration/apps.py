from django.apps import AppConfig

MODULE_NAME = "ajoutih_registration"

DEFAULT_CFG = {
    # Logins autorises a valider ou refuser une demande d'inscription.
    # La demande de l'utilisateur etait "seul Admin peut valider" : c'est la
    # valeur par defaut. La liste est surchargeable sans toucher au code, via
    # la table core_ModuleConfiguration.
    "validator_usernames": ["Admin"],
    # Roles attribues par defaut dans le formulaire de validation. Vide : le
    # validateur choisit explicitement, ce qui evite d'accorder un droit par
    # inadvertance.
    "default_roles": [],
    # Garde-fou contre le remplissage automatique du formulaire public.
    "max_pending_requests": 200,
    # Longueur du mot de passe temporaire genere a la validation.
    "temporary_password_length": 12,
    # Envoi automatique des identifiants au demandeur apres validation.
    # Mettre a False desactive l'envoi sans retirer le code : le validateur
    # voit alors le mot de passe a l'ecran et le transmet lui-meme.
    "send_approval_email": True,
    # Expediteur. None : DEFAULT_FROM_EMAIL des reglages Django.
    "approval_email_from": None,
    # Adresse de l'ecran de connexion, inseree dans le message. None : le
    # service la deduit de FRONTEND_URL ou de SITE_URL.
    "approval_email_login_url": None,
    # Sujet et corps, par langue. La langue retenue est celle choisie par le
    # demandeur dans le formulaire ; "en" sert de repli.
    # Variables disponibles : {username} {password} {other_names} {last_name}
    # {login_url}
    "approval_email_subject": {
        "en": "Your openIMIS account has been created",
        "fr": "Votre compte openIMIS a ete cree",
    },
    "approval_email_body": {
        "en": (
            "Hello {other_names} {last_name},\n\n"
            "Your openIMIS account request has been approved.\n\n"
            "Username: {username}\n"
            "Temporary password: {password}\n\n"
            "Sign in at {login_url} and change this password immediately.\n"
            "This password is temporary and was generated automatically.\n\n"
            "If you did not request this account, contact your administrator.\n"
        ),
        "fr": (
            "Bonjour {other_names} {last_name},\n\n"
            "Votre demande de compte openIMIS a ete validee.\n\n"
            "Nom d'utilisateur : {username}\n"
            "Mot de passe temporaire : {password}\n\n"
            "Connectez-vous sur {login_url} et changez ce mot de passe "
            "immediatement.\n"
            "Ce mot de passe est temporaire et a ete genere automatiquement.\n\n"
            "Si vous n'etes pas a l'origine de cette demande, contactez "
            "votre administrateur.\n"
        ),
    },
}


class AjoutihRegistrationConfig(AppConfig):
    name = MODULE_NAME
    verbose_name = "Ajoutih - demandes d'inscription"

    validator_usernames = []
    default_roles = []
    max_pending_requests = None
    temporary_password_length = None
    send_approval_email = True
    approval_email_from = None
    approval_email_login_url = None
    approval_email_subject = {}
    approval_email_body = {}

    def _load_config(self, cfg):
        for field in cfg:
            if hasattr(AjoutihRegistrationConfig, field):
                setattr(AjoutihRegistrationConfig, field, cfg[field])

    def ready(self):
        from core.models import ModuleConfiguration

        cfg = ModuleConfiguration.get_or_default(MODULE_NAME, DEFAULT_CFG)
        self._load_config(cfg)
