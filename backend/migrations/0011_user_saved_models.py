from tortoise import migrations
from tortoise.migrations import operations as ops
from tortoise.fields.base import OnDelete
from tortoise import fields

class Migration(migrations.Migration):
    dependencies = [('models', '0010_history_in_rank')]

    initial = False

    operations = [
        ops.CreateModel(
            name='UserSavedCafeCoffee',
            fields=[
                ('id', fields.IntField(generated=True, primary_key=True, unique=True, db_index=True)),
                ('user', fields.ForeignKeyField('models.User', source_field='user_id', db_constraint=True, to_field='id', related_name='user_saved_cafe_coffees', on_delete=OnDelete.CASCADE)),
                ('cafe_coffee', fields.ForeignKeyField('models.CafeCoffee', source_field='cafe_coffee_id', db_constraint=True, to_field='id', related_name='user_saved_cafe_coffees', on_delete=OnDelete.CASCADE)),
                ('created_at', fields.DatetimeField(auto_now=False, auto_now_add=True)),
            ],
            options={'table': 'user_saved_cafe_coffees', 'app': 'models', 'unique_together': (('user', 'cafe_coffee'),), 'pk_attr': 'id'},
            bases=['Model'],
        ),
        ops.CreateModel(
            name='UserSavedCoffee',
            fields=[
                ('id', fields.IntField(generated=True, primary_key=True, unique=True, db_index=True)),
                ('user', fields.ForeignKeyField('models.User', source_field='user_id', db_constraint=True, to_field='id', related_name='user_saved_coffees', on_delete=OnDelete.CASCADE)),
                ('coffee', fields.ForeignKeyField('models.Coffee', source_field='coffee_id', db_constraint=True, to_field='id', related_name='user_saved_coffees', on_delete=OnDelete.CASCADE)),
                ('created_at', fields.DatetimeField(auto_now=False, auto_now_add=True)),
            ],
            options={'table': 'user_saved_coffees', 'app': 'models', 'unique_together': (('user', 'coffee'),), 'pk_attr': 'id'},
            bases=['Model'],
        ),
        ops.RemoveField(model_name='UserCoffeeRating', name='is_pinned'),
    ]
