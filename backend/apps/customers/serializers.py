from rest_framework import serializers


class AddressInput(serializers.Serializer):
    governorate = serializers.CharField()
    city = serializers.CharField()
    area = serializers.CharField(required=False, allow_blank=True)
    street = serializers.CharField()
    building = serializers.CharField(required=False, allow_blank=True)
    landmark = serializers.CharField(required=False, allow_blank=True)
    notes = serializers.CharField(required=False, allow_blank=True)
    recipient_name = serializers.CharField(required=False, allow_blank=True, max_length=120)
    recipient_phone = serializers.CharField(required=False, allow_blank=True, max_length=20)
