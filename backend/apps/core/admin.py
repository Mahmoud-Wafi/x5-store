from django.contrib import admin

from apps.customers.models import Address, Customer
from apps.payments.models import PaymentProof
from apps.shipping.models import ShippingRate

from .models import StoreSettings

admin.site.register([StoreSettings, Customer, Address, PaymentProof, ShippingRate])
