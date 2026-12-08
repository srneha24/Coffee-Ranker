from tortoise import migrations
from tortoise.migrations import operations as ops
from tortoise.fields.base import OnDelete
from tortoise import fields
from tortoise.indexes import Index

class Migration(migrations.Migration):
    dependencies = [('models', '0008_user_coffee_rating_unique')]

    initial = False

    operations = [
        ops.AlterField(
            model_name='CafeCoffee',
            name='cafe',
            field=fields.ForeignKeyField('models.Cafe', source_field='cafe_id', db_index=True, db_constraint=True, to_field='id', related_name='cafe_coffees', on_delete=OnDelete.CASCADE),
        ),
        ops.AlterField(
            model_name='CafeCoffee',
            name='coffee',
            field=fields.ForeignKeyField('models.Coffee', source_field='coffee_id', db_index=True, db_constraint=True, to_field='id', related_name='cafe_coffees', on_delete=OnDelete.CASCADE),
        ),
        ops.AlterField(
            model_name='User',
            name='is_admin',
            field=fields.BooleanField(default=False, db_index=True),
        ),
        ops.AlterField(
            model_name='UserCoffeeRank',
            name='coffee',
            field=fields.ForeignKeyField('models.Coffee', source_field='coffee_id', db_index=True, db_constraint=True, to_field='id', related_name='user_coffee_ranks', on_delete=OnDelete.CASCADE),
        ),
        ops.AlterField(
            model_name='UserCoffeeRank',
            name='user',
            field=fields.ForeignKeyField('models.User', source_field='user_id', db_index=True, db_constraint=True, to_field='id', related_name='user_coffee_ranks', on_delete=OnDelete.CASCADE),
        ),
        ops.AlterField(
            model_name='UserCoffeeRating',
            name='cafe_coffee',
            field=fields.ForeignKeyField('models.CafeCoffee', source_field='cafe_coffee_id', db_index=True, db_constraint=True, to_field='id', related_name='user_coffee_ratings', on_delete=OnDelete.CASCADE),
        ),
        ops.AlterField(
            model_name='UserCoffeeRating',
            name='user',
            field=fields.ForeignKeyField('models.User', source_field='user_id', db_index=True, db_constraint=True, to_field='id', related_name='user_coffee_ratings', on_delete=OnDelete.CASCADE),
        ),
        ops.AddField(
            model_name='UserCoffeeRating',
            name='branch',
            field=fields.CharField(max_length=100),
        ),
        ops.AddIndex(
            model_name='UserCoffeeRating',
            index=Index(fields=['user_id', 'cafe_coffee_id']),
        ),
    ]
