from django.contrib import admin
from django.urls import include, path
from django.views.generic import TemplateView

from blog.views import blog_home

urlpatterns = [
    path('admin/', admin.site.urls),
    path('', blog_home, name='home'),
    path('about/', TemplateView.as_view(template_name='blog/about.html'), name='about'),
    path('blog/', include('blog.urls', namespace='blog'))
]
