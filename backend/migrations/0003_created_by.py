from tortoise import migrations
from tortoise.migrations import operations as ops
from tortoise.fields.base import OnDelete
from tortoise import fields

class Migration(migrations.Migration):
    dependencies = [('models', '0002_user_password_update_and_admin')]

    initial = False

    operations = [
        ops.AddField(
            model_name='Cafe',
            name='created_by',
            field=fields.ForeignKeyField('models.User', source_field='created_by_id', db_constraint=True, to_field='id', related_name='cafes', on_delete=OnDelete.CASCADE),
        ),
        ops.AddField(
            model_name='Coffee',
            name='created_by',
            field=fields.ForeignKeyField('models.User', source_field='created_by_id', db_constraint=True, to_field='id', related_name='coffees', on_delete=OnDelete.CASCADE),
        ),
        ops.AddField(
            model_name='User',
            name='created_by',
            field=fields.ForeignKeyField('models.User', source_field='created_by_id', null=True, db_constraint=True, to_field='id', related_name='created_users', on_delete=OnDelete.CASCADE),
        ),
    ]
