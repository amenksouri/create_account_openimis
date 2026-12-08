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
}


class AjoutihRegistrationConfig(AppConfig):
    name = MODULE_NAME
    verbose_name = "Ajoutih - demandes d'inscription"

    validator_usernames = []
    default_roles = []
    max_pending_requests = None
    temporary_password_length = None

    def _load_config(self, cfg):
        for field in cfg:
            if hasattr(AjoutihRegistrationConfig, field):
                setattr(AjoutihRegistrationConfig, field, cfg[field])

    def ready(self):
        from core.models import ModuleConfiguration

        cfg = ModuleConfiguration.get_or_default(MODULE_NAME, DEFAULT_CFG)
        self._load_config(cfg)
