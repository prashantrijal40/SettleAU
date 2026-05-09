from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('listings', '0012_listing_geocoordinates'),
    ]

    operations = [
        # JobApplication
        migrations.AddField(
            model_name='jobapplication',
            name='cover_letter',
            field=models.TextField(blank=True, default=''),
        ),
        migrations.AddField(
            model_name='jobapplication',
            name='resume',
            field=models.FileField(blank=True, null=True, upload_to='resumes/'),
        ),
        migrations.AddField(
            model_name='jobapplication',
            name='phone',
            field=models.CharField(blank=True, default='', max_length=32),
        ),
        migrations.AddField(
            model_name='jobapplication',
            name='contact_email',
            field=models.EmailField(blank=True, default='', max_length=254),
        ),
        migrations.AddField(
            model_name='jobapplication',
            name='years_experience',
            field=models.CharField(blank=True, default='', max_length=32),
        ),
        migrations.AddField(
            model_name='jobapplication',
            name='available_start',
            field=models.DateField(blank=True, null=True),
        ),
        # RoomApplication
        migrations.AddField(
            model_name='roomapplication',
            name='message',
            field=models.TextField(blank=True, default='', help_text='Why the applicant is a good fit'),
        ),
        migrations.AddField(
            model_name='roomapplication',
            name='phone',
            field=models.CharField(blank=True, default='', max_length=32),
        ),
        migrations.AddField(
            model_name='roomapplication',
            name='contact_email',
            field=models.EmailField(blank=True, default='', max_length=254),
        ),
        migrations.AddField(
            model_name='roomapplication',
            name='occupation',
            field=models.CharField(blank=True, default='', max_length=120),
        ),
        migrations.AddField(
            model_name='roomapplication',
            name='monthly_income',
            field=models.CharField(blank=True, default='', max_length=64),
        ),
        migrations.AddField(
            model_name='roomapplication',
            name='move_in_date',
            field=models.DateField(blank=True, null=True),
        ),
    ]
