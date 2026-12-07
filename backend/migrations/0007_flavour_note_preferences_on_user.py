from tortoise import migrations
from tortoise.migrations import operations as ops
from tortoise.contrib.postgres.fields import ArrayField

class Migration(migrations.Migration):
    dependencies = [('models', '0006_price_data_type_update')]

    initial = False

    operations = [
        ops.AddField(
            model_name='User',
            name='flavour_note_preferences',
            field=ArrayField(default=[], element_type='TEXT', null=True),
        ),
        ops.RunSQL(
            sql="""
            UPDATE users SET flavour_note_preferences = '{}' WHERE flavour_note_preferences IS NULL;
            ALTER TABLE users ALTER COLUMN flavour_note_preferences SET NOT NULL;
            """,
        ),
    ]
