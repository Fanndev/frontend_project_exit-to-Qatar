"""Disposable integration service. Never reads application credentials or data."""
import os
import tempfile
from unittest.mock import patch

os.environ['PYTHON_DOTENV_DISABLED'] = '1'
if os.environ.get('PAYMENT_RECORDS_QA') != '1':
    raise RuntimeError('PAYMENT_RECORDS_QA=1 is required')
from config.settings import *  # noqa: E402,F403

SECRET_KEY = 'synthetic-payment-records-integration-only'
DATABASES = {'default': {'ENGINE': 'django.db.backends.postgresql', 'HOST': 'qa-payment-db', 'PORT': '5432',
                         'NAME': 'qa_payment_records', 'USER': 'qa_payments', 'PASSWORD': 'disposable-qa-only'}}
ALLOWED_HOSTS = ['127.0.0.1', 'localhost', 'testserver']
DEBUG = False
MEDIA_ROOT = tempfile.mkdtemp(prefix='payment-records-qa-media-')
PRIVATE_DOCUMENT_ROOT = tempfile.mkdtemp(prefix='payment-records-qa-private-')
CACHES = {'default': {'BACKEND': 'django.core.cache.backends.locmem.LocMemCache'}}
PASSWORD_HASHERS = ['django.contrib.auth.hashers.MD5PasswordHasher']
EMAIL_BACKEND = 'django.core.mail.backends.locmem.EmailBackend'
BALESOTOMATIS_API_KEY = BALESOTOMATIS_NUMBER_ID = RESEND_API_KEY = ''
MIDTRANS_SERVER_KEY = MIDTRANS_CLIENT_KEY = ''
ENABLE_WHATSAPP_IN_DEBUG = False
CELERY_BROKER_URL = 'memory://'
CELERY_RESULT_BACKEND = 'cache+memory://'
REST_FRAMEWORK = {**REST_FRAMEWORK, 'DEFAULT_THROTTLE_CLASSES': []}  # noqa: F405
LOGGING = {'version': 1, 'disable_existing_loggers': True, 'handlers': {'null': {'class': 'logging.NullHandler'}}, 'root': {'handlers': ['null']}}
_outbound = patch('requests.sessions.Session.request', side_effect=AssertionError('Outbound provider calls forbidden in QA'))
_queue = patch('celery.app.task.Task.apply_async', return_value=None)
_outbound.start()
_queue.start()
