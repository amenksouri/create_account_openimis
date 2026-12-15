"""Regles metier des demandes d'inscription.

Isolees du schema GraphQL pour rester testables et pour que les deux points
d'entree (mutation anonyme, mutation de validation) partagent exactement les
memes controles.
"""

import logging
import secrets
import string
from datetime import datetime

from django.conf import settings
from django.core.mail import send_mail
from django.utils import timezone

from core.models import InteractiveUser, User
from core.schema import check_email_validity, update_or_create_user
from core.user_types import UT_INTERACTIVE

from .apps import AjoutihRegistrationConfig
from .models import AccountRequest, STATUS_APPROVED, STATUS_PENDING, STATUS_REJECTED

logger = logging.getLogger(__name__)


class RegistrationError(Exception):
    """Erreur metier destinee a etre affichee telle quelle au visiteur."""


def is_validator(user):
    """Seuls les logins listes dans la configuration peuvent statuer.

    Par defaut la liste ne contient qu'« Admin ». On compare le login et non
    un droit, parce que la demande etait explicitement "seul Admin valide" :
    un droit comme user.create pourrait etre accorde a un role entier.
    """
    if user is None or user.is_anonymous or not getattr(user, "id", None):
        return False
    allowed = AjoutihRegistrationConfig.validator_usernames or []
    return user.username in allowed


def generate_temporary_password(length=None):
    """Mot de passe aleatoire respectant la politique de core.

    Le .env impose majuscule, minuscule, chiffre et symbole : on en place un de
    chaque avant de completer, puis on melange, sinon un tirage purement
    aleatoire echoue regulierement a la validation.
    """
    length = length or AjoutihRegistrationConfig.temporary_password_length or 12
    length = max(length, 8)
    symbols = "!@#$%^&*-_=+"
    required = [
        secrets.choice(string.ascii_uppercase),
        secrets.choice(string.ascii_lowercase),
        secrets.choice(string.digits),
        secrets.choice(symbols),
    ]
    alphabet = string.ascii_letters + string.digits + symbols
    rest = [secrets.choice(alphabet) for _ in range(length - len(required))]
    chars = required + rest
    # secrets.SystemRandom().shuffle melange en place avec une source sure.
    secrets.SystemRandom().shuffle(chars)
    return "".join(chars)


def _login_url():
    """Adresse de l'ecran de connexion inseree dans le message.

    Priorite a la configuration du module, puis a FRONTEND_URL, puis a
    SITE_URL : sur une installation dockerisee seule la seconde est renseignee,
    sur l'installation locale c'est l'inverse.
    """
    configured = AjoutihRegistrationConfig.approval_email_login_url
    if configured:
        return configured
    base = getattr(settings, "FRONTEND_URL", None) or getattr(settings, "SITE_URL", "")
    base = (base or "").rstrip("/")
    return f"{base}/front/" if base else "l'adresse de votre instance openIMIS"


def _pick(mapping, language):
    """Texte dans la langue du demandeur, avec repli sur l'anglais."""
    if not isinstance(mapping, dict):
        return mapping or ""
    return mapping.get(language) or mapping.get("en") or next(iter(mapping.values()), "")


def send_approval_email(account_request, password):
    """Transmet les identifiants au demandeur. Retourne True si l'envoi a eu lieu.

    L'echec n'est jamais remonte comme une erreur : le compte est deja cree a ce
    stade, et faire echouer la validation parce que le serveur SMTP est
    injoignable laisserait une demande « en attente » alors que l'utilisateur
    existe. Le validateur voit le mot de passe a l'ecran et peut le transmettre
    autrement ; le resultat de l'envoi lui est indique.
    """
    if not AjoutihRegistrationConfig.send_approval_email:
        return False
    if not account_request.email:
        logger.warning(
            "Demande %s validee sans adresse de courriel : pas d'envoi.",
            account_request.id,
        )
        return False

    language = (account_request.language or "en").lower()[:2]
    context = {
        "username": account_request.username,
        "password": password,
        "other_names": account_request.other_names,
        "last_name": account_request.last_name,
        "login_url": _login_url(),
    }

    try:
        subject = _pick(AjoutihRegistrationConfig.approval_email_subject, language)
        body = _pick(AjoutihRegistrationConfig.approval_email_body, language)
        # format_map plutot que format : une accolade laissee dans un modele
        # surcharge en base ne doit pas faire echouer l'envoi avec une KeyError.
        subject = subject.format_map(_Safe(context))
        body = body.format_map(_Safe(context))

        sent = send_mail(
            subject=subject,
            message=body,
            from_email=AjoutihRegistrationConfig.approval_email_from
            or getattr(settings, "DEFAULT_FROM_EMAIL", None),
            recipient_list=[account_request.email],
            fail_silently=False,
        )
    except Exception:
        # Le mot de passe ne doit apparaitre dans aucun journal : on ne trace
        # que l'identifiant de la demande et la pile.
        logger.exception(
            "Echec de l'envoi du courriel de validation pour la demande %s.",
            account_request.id,
        )
        return False

    if not sent:
        logger.warning(
            "Courriel de validation non envoye pour la demande %s.", account_request.id
        )
    return bool(sent)


class _Safe(dict):
    """Laisse intacte une variable inconnue au lieu de lever KeyError."""

    def __missing__(self, key):
        return "{%s}" % key


def submit_request(data):
    """Enregistre une demande deposee par un visiteur non connecte."""
    username = (data.get("username") or "").strip()
    email = (data.get("email") or "").strip()

    if not username:
        raise RegistrationError("Le nom d'utilisateur est obligatoire.")
    if not (data.get("last_name") or "").strip():
        raise RegistrationError("Le nom est obligatoire.")
    if not (data.get("other_names") or "").strip():
        raise RegistrationError("Le prenom est obligatoire.")
    if not email or not check_email_validity(email):
        raise RegistrationError("L'adresse de courriel est invalide.")

    # Un compte existant n'est jamais revele comme tel au visiteur : le message
    # est le meme que pour une demande en double, pour ne pas transformer le
    # formulaire en oracle a noms d'utilisateur.
    taken = User.objects.filter(username__iexact=username).exists()
    pending = AccountRequest.objects.filter(
        username__iexact=username, status=STATUS_PENDING
    ).exists()
    if taken or pending:
        raise RegistrationError(
            "Ce nom d'utilisateur n'est pas disponible. Choisissez-en un autre."
        )

    max_pending = AjoutihRegistrationConfig.max_pending_requests or 200
    if AccountRequest.objects.filter(status=STATUS_PENDING).count() >= max_pending:
        raise RegistrationError(
            "Les demandes d'inscription sont momentanement fermees. Reessayez plus tard."
        )

    return AccountRequest.objects.create(
        username=username,
        last_name=data["last_name"].strip(),
        other_names=data["other_names"].strip(),
        email=email,
        phone=(data.get("phone") or "").strip() or None,
        language=data.get("language") or "en",
        motivation=(data.get("motivation") or "").strip() or None,
    )


def approve_request(request_id, roles, validator):
    """Cree le compte et retourne (demande, mot de passe, courriel envoye)."""
    if not is_validator(validator):
        raise RegistrationError("Vous n'etes pas autorise a valider une inscription.")

    account_request = AccountRequest.objects.filter(id=request_id).first()
    if account_request is None:
        raise RegistrationError("Demande introuvable.")
    if account_request.status != STATUS_PENDING:
        raise RegistrationError("Cette demande a deja ete traitee.")
    if not roles:
        raise RegistrationError("Choisissez au moins un role.")

    if User.objects.filter(username__iexact=account_request.username).exists():
        raise RegistrationError(
            "Un compte portant ce nom d'utilisateur existe deja. Refusez la demande."
        )

    password = generate_temporary_password()
    data = {
        "username": account_request.username,
        "last_name": account_request.last_name,
        "other_names": account_request.other_names,
        "email": account_request.email,
        "phone": account_request.phone,
        "password": password,
        "language": account_request.language,
        "user_types": [UT_INTERACTIVE],
        "roles": list(roles),
        "districts": [],
    }
    core_user = update_or_create_user(data, validator)

    account_request.status = STATUS_APPROVED
    account_request.reviewed_by = validator
    account_request.reviewed_date = timezone.now()
    account_request.created_user = core_user
    account_request.save()

    # Apres le save : si l'envoi echoue, le compte et la demande restent
    # dans un etat coherent.
    email_sent = send_approval_email(account_request, password)

    return account_request, password, email_sent


def reject_request(request_id, reason, validator):
    if not is_validator(validator):
        raise RegistrationError("Vous n'etes pas autorise a refuser une inscription.")

    account_request = AccountRequest.objects.filter(id=request_id).first()
    if account_request is None:
        raise RegistrationError("Demande introuvable.")
    if account_request.status != STATUS_PENDING:
        raise RegistrationError("Cette demande a deja ete traitee.")

    account_request.status = STATUS_REJECTED
    account_request.reviewed_by = validator
    account_request.reviewed_date = timezone.now()
    account_request.rejection_reason = (reason or "").strip() or None
    account_request.save()
    return account_request
