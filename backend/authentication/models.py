from django.contrib.auth.models import AbstractUser
from django.db import models

class Permission(models.Model):
    """
    Granular permissions/capabilities.
    """
    code = models.CharField(max_length=100, unique=True)
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)

    def __str__(self):
        return self.name

class Role(models.Model):
    """
    Defines user roles like Admin, Supervisor, Operator.
    """
    name = models.CharField(max_length=50, unique=True)
    description = models.TextField(blank=True)
    permissions = models.ManyToManyField(Permission, blank=True, related_name='roles')

    def __str__(self):
        return self.name

class User(AbstractUser):
    """
    Custom User model to include role-based access.
    """
    role = models.ForeignKey(
        Role, 
        on_delete=models.SET_NULL, 
        null=True, 
        related_name='users',
        help_text="Designated role for the user."
    )
    
    def __str__(self):
        return f"{self.username} ({self.role.name if self.role else 'No Role'})"
