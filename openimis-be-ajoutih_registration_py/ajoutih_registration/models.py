import uuid

from django.conf import settings
from django.db import models

STATUS_PENDING = "PENDING"
STATUS_APPROVED = "APPROVED"
STATUS_REJECTED = "REJECTED"

STATUS_CHOICES = (
    (STATUS_PENDING, "En attente"),
    (STATUS_APPROVED, "Approuvee"),
    (STATUS_REJECTED, "Refusee"),
)


class AccountRequest(models.Model):
    """Une demande d'ouverture de compte deposee par un visiteur non connecte.

    Aucun compte n'est cree tant qu'un validateur n'a pas approuve la demande.
    Volontairement, aucun mot de passe n'est stocke ici : il est genere au
    moment de la validation et affiche une seule fois au validateur.
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    username = models.CharField(max_length=25)
    last_name = models.CharField(max_length=100)
    other_names = models.CharField(max_length=100)
    email = models.CharField(max_length=200)
    phone = models.CharField(max_length=50, blank=True, null=True)
    # Langue de l'interface du futur compte : obligatoire cote core.
    language = models.CharField(max_length=5, default="en")
    # Pourquoi le visiteur demande un acces : le validateur en a besoin pour
    # decider, c'est la seule information libre du formulaire.
    motivation = models.TextField(blank=True, null=True)

    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default=STATUS_PENDING)
    requested_date = models.DateTimeField(auto_now_add=True)

    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reviewed_account_requests",
    )
    reviewed_date = models.DateTimeField(blank=True, null=True)
    rejection_reason = models.TextField(blank=True, null=True)

    # Le compte effectivement cree, une fois la demande approuvee.
    created_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="origin_account_request",
    )

    class Meta:
        db_table = "ajoutih_AccountRequest"
        ordering = ["-requested_date"]

    def __str__(self):
        return f"{self.username} ({self.status})"
