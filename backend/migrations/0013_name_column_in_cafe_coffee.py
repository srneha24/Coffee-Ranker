from tortoise import migrations
from tortoise.migrations import operations as ops
from models import TrigramGinIndex
from tortoise import fields

class Migration(migrations.Migration):
    dependencies = [('models', '0012_trigram_indexes_and_visit_date')]

    initial = False

    operations = [
        ops.AddField(
            model_name='CafeCoffee',
            name='name',
            field=fields.CharField(max_length=100, null=True),
        ),
        ops.AddIndex(
            model_name='CafeCoffee',
            index=TrigramGinIndex(fields=['name']),
        ),
        ops.AlterField(
            model_name='UserCoffeeRating',
            name='visit_date',
            field=fields.DateField(),
        ),
        ops.RunSQL(
            sql="""
            UPDATE cafe_coffees SET name = coffees.name FROM coffees WHERE cafe_coffees.coffee_id = coffees.id;
            """,
        ),
    ]
