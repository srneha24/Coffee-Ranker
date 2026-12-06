from tortoise import migrations
from tortoise.migrations import operations as ops
from tortoise.migrations.constraints import UniqueConstraint

class Migration(migrations.Migration):
    dependencies = [('models', '0004_description_in_cafe_coffee')]

    initial = False

    operations = [
        ops.AddConstraint(
            model_name='CafeCoffee',
            constraint=UniqueConstraint(fields=('cafe', 'coffee'), name=None),
        ),
    ]
