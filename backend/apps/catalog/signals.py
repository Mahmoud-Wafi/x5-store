from django.contrib.postgres.search import SearchVector
from django.db.models import Value
from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import Product


@receiver(post_save, sender=Product)
def update_search_vector(sender, instance, **kwargs):
    # اسم + وصف + كوليكشن. (الـupdate مبيقبلش joined fields فبنمرر الاسم Value)
    Product.objects.filter(pk=instance.pk).update(
        search_vector=SearchVector("name_ar", weight="A", config="simple")
        + SearchVector("description", weight="B", config="simple")
        + SearchVector(Value(instance.collection.name_ar), weight="C", config="simple")
    )
