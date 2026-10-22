"""Only for the disposable field-finance HTTP/browser integration runner."""
import os
import tempfile
os.environ['PYTHON_DOTENV_DISABLED'] = '1'
from config.settings import *  # noqa: F403,E402
if os.environ.get('FIELD_FINANCE_QA') != '1':
    raise RuntimeError('Explicit FIELD_FINANCE_QA=1 is required')
DATABASES = {'default': {'ENGINE': 'django.db.backends.postgresql', 'HOST': '127.0.0.1', 'PORT': '55449',
    'NAME': 'qa_reports_structured', 'USER': 'qa_reports', 'PASSWORD': ''}}
SECRET_KEY = 'disposable-field-finance-only-not-for-production'
ALLOWED_HOSTS = ['127.0.0.1', 'localhost', 'testserver']
DEBUG = False
MEDIA_ROOT = tempfile.mkdtemp(prefix='field-finance-qa-')
PRIVATE_DOCUMENT_ROOT = tempfile.mkdtemp(prefix='field-finance-private-')
CACHES = {'default': {'BACKEND': 'django.core.cache.backends.locmem.LocMemCache'}}
PASSWORD_HASHERS = ['django.contrib.auth.hashers.MD5PasswordHasher']
EMAIL_BACKEND = 'django.core.mail.backends.locmem.EmailBackend'
BALESOTOMATIS_API_KEY = BALESOTOMATIS_NUMBER_ID = RESEND_API_KEY = ''
MIDTRANS_SERVER_KEY = MIDTRANS_CLIENT_KEY = ''
ENABLE_WHATSAPP_IN_DEBUG = False
CELERY_TASK_ALWAYS_EAGER = True
CELERY_BROKER_URL = 'memory://'
CELERY_RESULT_BACKEND = 'cache+memory://'
REST_FRAMEWORK = {**REST_FRAMEWORK, 'DEFAULT_THROTTLE_CLASSES': []}  # noqa: F405
LOGGING = {'version': 1, 'disable_existing_loggers': True, 'handlers': {'null': {'class': 'logging.NullHandler'}}, 'root': {'handlers': ['null']}}
