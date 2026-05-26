from django.shortcuts import render, redirect
from django.contrib.auth.decorators import login_required
from django.utils.decorators import method_decorator
from django.views import View
from django import forms
from unfold.widgets import UnfoldAdminTextInputWidget
from django_otp import login as otp_login, user_has_device, match_token
from django_otp.plugins.otp_totp.models import TOTPDevice
from django.core.exceptions import ObjectDoesNotExist
import qrcode
import qrcode.image.svg
from io import BytesIO

class Admin2FAForm(forms.Form):
    token = forms.CharField(
        label="Authentication Code",
        max_length=6,
        min_length=6,
        widget=UnfoldAdminTextInputWidget(attrs={
            'placeholder': '123456',
            'autocomplete': 'one-time-code',
            'autofocus': True,
        })
    )

@method_decorator(login_required(login_url='admin:login'), name='dispatch')
class Admin2FASetupView(View):
    def get(self, request):
        if user_has_device(request.user, confirmed=True):
            return redirect('admin:index')
            
        # Ensure a device exists (defaults to confirmed=False)
        device, created = TOTPDevice.objects.get_or_create(user=request.user, name="Default", defaults={'confirmed': False})
        
        # If already confirmed somehow, redirect
        if device.confirmed:
            return redirect('admin:index')
        
        # Generate QR code
        url = device.config_url
        factory = qrcode.image.svg.SvgPathImage
        img = qrcode.make(url, image_factory=factory, box_size=10)
        stream = BytesIO()
        img.save(stream)
        qr_svg = stream.getvalue().decode()
        
        form = Admin2FAForm()
        context = {
            'form': form,
            'qr_svg': qr_svg,
            'title': 'Set up Two-Factor Authentication',
            'site_header': 'SettleAU Admin',
        }
        return render(request, 'admin/2fa_setup.html', context)

    def post(self, request):
        form = Admin2FAForm(request.POST)
        if form.is_valid():
            token = form.cleaned_data['token']
            try:
                device = TOTPDevice.objects.get(user=request.user, name="Default")
                if device.verify_token(token):
                    # Mark the device as confirmed
                    device.confirmed = True
                    device.save()
                    otp_login(request, device)
                    return redirect('admin:index')
                else:
                    form.add_error('token', 'Invalid token. Please try again.')
            except ObjectDoesNotExist:
                return redirect('admin:2fa_setup')
        
        # Re-generate QR for rendering on error
        try:
            device = TOTPDevice.objects.get(user=request.user, name="Default")
            url = device.config_url
            factory = qrcode.image.svg.SvgPathImage
            img = qrcode.make(url, image_factory=factory, box_size=10)
            stream = BytesIO()
            img.save(stream)
            qr_svg = stream.getvalue().decode()
        except ObjectDoesNotExist:
            return redirect('admin:2fa_setup')
            
        context = {
            'form': form,
            'qr_svg': qr_svg,
            'title': 'Set up Two-Factor Authentication',
            'site_header': 'SettleAU Admin',
        }
        return render(request, 'admin/2fa_setup.html', context)

@method_decorator(login_required(login_url='admin:login'), name='dispatch')
class Admin2FAVerifyView(View):
    def get(self, request):
        if not user_has_device(request.user, confirmed=True):
            return redirect('admin:2fa_setup')
            
        if request.user.is_verified():
            return redirect('admin:index')
            
        form = Admin2FAForm()
        context = {
            'form': form,
            'title': 'Two-Factor Authentication',
            'site_header': 'SettleAU Admin',
            'next': request.GET.get('next', '/admin/')
        }
        return render(request, 'admin/2fa_verify.html', context)

    def post(self, request):
        if not user_has_device(request.user, confirmed=True):
            return redirect('admin:2fa_setup')

        form = Admin2FAForm(request.POST)
        next_url = request.POST.get('next', '/admin/')
        if form.is_valid():
            token = form.cleaned_data['token']
            device = match_token(request.user, token)
            if device:
                otp_login(request, device)
                return redirect(next_url)
            else:
                form.add_error('token', 'Invalid token. Please try again.')
                
        context = {
            'form': form,
            'title': 'Two-Factor Authentication',
            'site_header': 'SettleAU Admin',
            'next': next_url
        }
        return render(request, 'admin/2fa_verify.html', context)
