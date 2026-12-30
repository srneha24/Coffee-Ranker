from tortoise import migrations
from tortoise.migrations import operations as ops
from tortoise.indexes import Index

class Migration(migrations.Migration):
    dependencies = [('models', '0014_image_url_updated_to_image_id')]

    initial = False

    operations = [
        ops.RemoveConstraint(
            model_name='CafeCoffee',
            name=None,
            fields=['cafe', 'coffee'],
        ),
        ops.AddIndex(
            model_name='CafeCoffee',
            index=Index(fields=['cafe_id', 'coffee_id']),
        ),
    ]
