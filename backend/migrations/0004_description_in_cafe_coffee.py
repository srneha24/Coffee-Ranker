from tortoise import migrations
from tortoise.migrations import operations as ops
from tortoise import fields

class Migration(migrations.Migration):
    dependencies = [('models', '0003_created_by')]

    initial = False

    operations = [
        ops.AddField(
            model_name='CafeCoffee',
            name='description',
            field=fields.TextField(null=True, unique=False),
        ),
    ]
