import graphene

from .models import AccountRequest, STATUS_PENDING
from .services import (
    RegistrationError,
    approve_request,
    is_validator,
    reject_request,
    submit_request,
)


class AccountRequestType(graphene.ObjectType):
    """Expose une demande. Volontairement plat : la file d'attente est courte
    et n'a pas besoin de la pagination Relay."""

    id = graphene.String()
    username = graphene.String()
    last_name = graphene.String()
    other_names = graphene.String()
    email = graphene.String()
    phone = graphene.String()
    language = graphene.String()
    motivation = graphene.String()
    status = graphene.String()
    requested_date = graphene.DateTime()
    reviewed_by = graphene.String()
    reviewed_date = graphene.DateTime()
    rejection_reason = graphene.String()

    @staticmethod
    def from_model(obj):
        return AccountRequestType(
            id=str(obj.id),
            username=obj.username,
            last_name=obj.last_name,
            other_names=obj.other_names,
            email=obj.email,
            phone=obj.phone,
            language=obj.language,
            motivation=obj.motivation,
            status=obj.status,
            requested_date=obj.requested_date,
            reviewed_by=obj.reviewed_by.username if obj.reviewed_by else None,
            reviewed_date=obj.reviewed_date,
            rejection_reason=obj.rejection_reason,
        )


class Query(graphene.ObjectType):
    account_requests = graphene.List(
        AccountRequestType,
        status=graphene.String(),
        description="Demandes d'inscription. Reserve aux validateurs.",
    )
    is_account_request_validator = graphene.Boolean(
        description="Indique si l'utilisateur connecte peut statuer sur les demandes.",
    )

    def resolve_account_requests(self, info, status=None, **kwargs):
        # Pas d'exception ici : la page appelle cette query au chargement et un
        # refus brutal remonterait comme une erreur reseau. Une liste vide est
        # suffisante, l'interface n'affiche la file qu'aux validateurs.
        if not is_validator(info.context.user):
            return []
        queryset = AccountRequest.objects.all()
        if status:
            queryset = queryset.filter(status=status)
        return [AccountRequestType.from_model(obj) for obj in queryset]

    def resolve_is_account_request_validator(self, info, **kwargs):
        return is_validator(info.context.user)


class CreateAccountRequestMutation(graphene.Mutation):
    """Depot d'une demande par un visiteur non connecte."""

    class Arguments:
        username = graphene.String(required=True)
        last_name = graphene.String(required=True)
        other_names = graphene.String(required=True)
        email = graphene.String(required=True)
        phone = graphene.String()
        language = graphene.String()
        motivation = graphene.String()

    success = graphene.Boolean()
    error = graphene.String()

    def mutate(self, info, **data):
        try:
            submit_request(data)
            return CreateAccountRequestMutation(success=True)
        except RegistrationError as exc:
            return CreateAccountRequestMutation(success=False, error=str(exc))
        except Exception as exc:  # pragma: no cover - garde-fou
            return CreateAccountRequestMutation(
                success=False, error=f"Erreur inattendue : {exc}"
            )


class ApproveAccountRequestMutation(graphene.Mutation):
    """Cree le compte. Le mot de passe temporaire n'est retourne qu'ici, il
    n'est stocke nulle part : si le validateur le perd, il faut le
    reinitialiser depuis l'administration."""

    class Arguments:
        id = graphene.String(required=True)
        roles = graphene.List(graphene.Int, required=True)

    success = graphene.Boolean()
    error = graphene.String()
    username = graphene.String()
    temporary_password = graphene.String()
    # Indique au validateur s'il doit transmettre le mot de passe lui-meme.
    email_sent = graphene.Boolean()

    def mutate(self, info, id, roles):
        try:
            account_request, password, email_sent = approve_request(
                id, roles, info.context.user
            )
            return ApproveAccountRequestMutation(
                success=True,
                username=account_request.username,
                temporary_password=password,
                email_sent=email_sent,
            )
        except RegistrationError as exc:
            return ApproveAccountRequestMutation(success=False, error=str(exc))
        except Exception as exc:  # pragma: no cover - garde-fou
            return ApproveAccountRequestMutation(
                success=False, error=f"Erreur inattendue : {exc}"
            )


class RejectAccountRequestMutation(graphene.Mutation):
    class Arguments:
        id = graphene.String(required=True)
        reason = graphene.String()

    success = graphene.Boolean()
    error = graphene.String()

    def mutate(self, info, id, reason=None):
        try:
            reject_request(id, reason, info.context.user)
            return RejectAccountRequestMutation(success=True)
        except RegistrationError as exc:
            return RejectAccountRequestMutation(success=False, error=str(exc))
        except Exception as exc:  # pragma: no cover - garde-fou
            return RejectAccountRequestMutation(
                success=False, error=f"Erreur inattendue : {exc}"
            )


class Mutation(graphene.ObjectType):
    create_account_request = CreateAccountRequestMutation.Field()
    approve_account_request = ApproveAccountRequestMutation.Field()
    reject_account_request = RejectAccountRequestMutation.Field()
