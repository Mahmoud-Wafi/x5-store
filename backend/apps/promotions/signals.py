from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from .models import Promotion


@receiver([post_save, post_delete], sender=Promotion)
def invalidate_promotions(sender, **kwargs):
    from .tasks import refresh_active_promotions

    refresh_active_promotions()  # بسيطة وسريعة، ومتزامنة عشان الشارات تتحدّث فورًا حتى من غير worker
