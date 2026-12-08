from tortoise import migrations
from tortoise.migrations import operations as ops
from tortoise.contrib.postgres.fields import ArrayField
from tortoise.migrations.constraints import UniqueConstraint

class Migration(migrations.Migration):
    dependencies = [('models', '0007_flavour_note_preferences_on_user')]

    initial = False

    operations = [
        ops.AlterField(
            model_name='User',
            name='flavour_note_preferences',
            field=ArrayField(default=[], element_type='TEXT'),
        ),
        ops.AddConstraint(
            model_name='UserCoffeeRank',
            constraint=UniqueConstraint(fields=('user', 'coffee'), name=None),
        ),
    ]
