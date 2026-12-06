from tortoise import migrations
from tortoise.migrations import operations as ops
import functools
from json import dumps, loads
from tortoise import fields

class Migration(migrations.Migration):
    dependencies = [('models', '0005_cafe_and_coffee_unique')]

    initial = False

    operations = [
        ops.RemoveField(model_name="CafeCoffee", name="price"),
        ops.AddField(
            model_name="CafeCoffee",
            name="price",
            field=fields.JSONField(default=dict),
        ),
    ]
