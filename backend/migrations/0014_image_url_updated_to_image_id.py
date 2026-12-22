from tortoise import migrations
from tortoise.migrations import operations as ops
from tortoise import fields

class Migration(migrations.Migration):
    dependencies = [('models', '0013_name_column_in_cafe_coffee')]

    initial = False

    operations = [
        ops.AlterField(
            model_name='CafeCoffee',
            name='name',
            field=fields.CharField(max_length=100),
        ),
        ops.RenameField(
            model_name='Coffee',
            old_name='image_url',
            new_name='image_id',
        ),
        ops.RenameField(
            model_name='UserCoffeeRating',
            old_name='image_url',
            new_name='image_id',
        ),
    ]
