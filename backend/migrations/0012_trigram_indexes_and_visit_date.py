from tortoise import migrations
from tortoise.migrations import operations as ops
from models import TrigramGinIndex
from tortoise import fields

class Migration(migrations.Migration):
    dependencies = [('models', '0011_user_saved_models')]

    initial = False

    operations = [
        ops.AddIndex(
            model_name='Cafe',
            index=TrigramGinIndex(fields=['name']),
        ),
        ops.AddIndex(
            model_name='Coffee',
            index=TrigramGinIndex(fields=['name']),
        ),
        ops.AddField(
            model_name='UserCoffeeRating',
            name='visit_date',
            field=fields.DateField(auto_now=False, auto_now_add=False, null=True),
        ),
        ops.RunSQL(
            sql="""
            UPDATE user_coffee_ratings SET visit_date = created_at::date WHERE visit_date IS NULL;
            ALTER TABLE user_coffee_ratings ALTER COLUMN visit_date SET NOT NULL;
            """,
        ),
    ]
