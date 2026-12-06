from tortoise import migrations
from tortoise.migrations import operations as ops
import models
from tortoise.contrib.postgres.fields import ArrayField
from tortoise.fields.base import OnDelete
from tortoise import fields

class Migration(migrations.Migration):
    initial = True

    operations = [
        ops.CreateModel(
            name='Cafe',
            fields=[
                ('id', fields.IntField(generated=True, primary_key=True, unique=True, db_index=True)),
                ('name', fields.CharField(max_length=100)),
                ('branches', ArrayField(default=[], element_type='TEXT')),
                ('created_at', fields.DatetimeField(auto_now=False, auto_now_add=True)),
                ('updated_at', fields.DatetimeField(auto_now=True, auto_now_add=False)),
            ],
            options={'table': 'cafes', 'app': 'models', 'pk_attr': 'id'},
            bases=['Model'],
        ),
        ops.CreateModel(
            name='Coffee',
            fields=[
                ('id', fields.IntField(generated=True, primary_key=True, unique=True, db_index=True)),
                ('name', fields.CharField(max_length=100)),
                ('description', fields.TextField(unique=False)),
                ('is_milk_based', fields.CharEnumField(default=models.Coffee.IsMilkBased.NO, description='YES: yes\nNO: no\nPARTIALLY: partially', enum_type=models.Coffee.IsMilkBased, max_length=20)),
                ('image_url', fields.CharField(null=True, max_length=255)),
                ('created_at', fields.DatetimeField(auto_now=False, auto_now_add=True)),
                ('updated_at', fields.DatetimeField(auto_now=True, auto_now_add=False)),
            ],
            options={'table': 'coffees', 'app': 'models', 'pk_attr': 'id'},
            bases=['Model'],
        ),
        ops.CreateModel(
            name='CafeCoffee',
            fields=[
                ('id', fields.IntField(generated=True, primary_key=True, unique=True, db_index=True)),
                ('cafe', fields.ForeignKeyField('models.Cafe', source_field='cafe_id', db_constraint=True, to_field='id', related_name='cafe_coffees', on_delete=OnDelete.CASCADE)),
                ('coffee', fields.ForeignKeyField('models.Coffee', source_field='coffee_id', db_constraint=True, to_field='id', related_name='cafe_coffees', on_delete=OnDelete.CASCADE)),
                ('price', fields.DecimalField(null=True, max_digits=10, decimal_places=2)),
                ('created_at', fields.DatetimeField(auto_now=False, auto_now_add=True)),
                ('updated_at', fields.DatetimeField(auto_now=True, auto_now_add=False)),
            ],
            options={'table': 'cafe_coffees', 'app': 'models', 'pk_attr': 'id'},
            bases=['Model'],
        ),
        ops.CreateModel(
            name='User',
            fields=[
                ('id', fields.IntField(generated=True, primary_key=True, unique=True, db_index=True)),
                ('name', fields.CharField(max_length=100)),
                ('username', fields.CharField(unique=True, max_length=50)),
                ('password', fields.CharField(max_length=128)),
                ('coffee_preferences', ArrayField(default=[], element_type='TEXT')),
                ('created_at', fields.DatetimeField(auto_now=False, auto_now_add=True)),
                ('updated_at', fields.DatetimeField(auto_now=True, auto_now_add=False)),
            ],
            options={'table': 'users', 'app': 'models', 'pk_attr': 'id'},
            bases=['Model'],
        ),
        ops.CreateModel(
            name='UserCoffeeRank',
            fields=[
                ('id', fields.IntField(generated=True, primary_key=True, unique=True, db_index=True)),
                ('user', fields.ForeignKeyField('models.User', source_field='user_id', db_constraint=True, to_field='id', related_name='user_coffee_ranks', on_delete=OnDelete.CASCADE)),
                ('coffee', fields.ForeignKeyField('models.Coffee', source_field='coffee_id', db_constraint=True, to_field='id', related_name='user_coffee_ranks', on_delete=OnDelete.CASCADE)),
                ('rank', fields.IntField()),
                ('created_at', fields.DatetimeField(auto_now=False, auto_now_add=True)),
                ('updated_at', fields.DatetimeField(auto_now=True, auto_now_add=False)),
            ],
            options={'table': 'user_coffee_ranks', 'app': 'models', 'pk_attr': 'id'},
            bases=['Model'],
        ),
        ops.CreateModel(
            name='UserCoffeeRating',
            fields=[
                ('id', fields.IntField(generated=True, primary_key=True, unique=True, db_index=True)),
                ('user', fields.ForeignKeyField('models.User', source_field='user_id', db_constraint=True, to_field='id', related_name='user_coffee_ratings', on_delete=OnDelete.CASCADE)),
                ('cafe_coffee', fields.ForeignKeyField('models.CafeCoffee', source_field='cafe_coffee_id', db_constraint=True, to_field='id', related_name='user_coffee_ratings', on_delete=OnDelete.CASCADE)),
                ('rating', fields.FloatField()),
                ('coffee_additions', ArrayField(default=[], element_type='TEXT')),
                ('notes', fields.TextField(null=True, unique=False)),
                ('is_pinned', fields.BooleanField(default=False)),
                ('image_url', fields.CharField(null=True, max_length=255)),
                ('sleep_quality', fields.IntField(null=True)),
                ('tags', ArrayField(default=[], element_type='TEXT')),
                ('created_at', fields.DatetimeField(auto_now=False, auto_now_add=True)),
                ('updated_at', fields.DatetimeField(auto_now=True, auto_now_add=False)),
            ],
            options={'table': 'user_coffee_ratings', 'app': 'models', 'pk_attr': 'id'},
            bases=['Model'],
        ),
    ]
