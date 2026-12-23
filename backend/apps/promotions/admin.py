from django.contrib import admin

from .models import Promotion, PromotionRedemption

admin.site.register([Promotion, PromotionRedemption])
