from django.db import migrations

NUMBER = "01284036110"


def fill(apps, schema_editor):
    S = apps.get_model("core", "StoreSettings")
    s, _ = S.objects.get_or_create(pk=1)
    changed = False
    if not s.instapay_handle:
        s.instapay_handle = NUMBER; changed = True
    if not s.vodafone_cash_number:
        s.vodafone_cash_number = NUMBER; changed = True
    if changed:
        s.save()


class Migration(migrations.Migration):
    dependencies = [("core", "0002_payment_info")]
    operations = [migrations.RunPython(fill, migrations.RunPython.noop)]
