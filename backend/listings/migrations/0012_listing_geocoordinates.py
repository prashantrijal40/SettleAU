from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('listings', '0011_alter_joblisting_is_active_alter_joblisting_job_type_and_more'),
    ]

    operations = [
        migrations.AddField(
            model_name='joblisting',
            name='latitude',
            field=models.FloatField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name='joblisting',
            name='longitude',
            field=models.FloatField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name='roomlisting',
            name='latitude',
            field=models.FloatField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name='roomlisting',
            name='longitude',
            field=models.FloatField(blank=True, null=True),
        ),
    ]
