"""Settings for an isolated team integration QA database, never development."""
import os
from pathlib import Path
from config.settings import *  # noqa: F403

QA_ROOT = Path(os.environ["TEAM_QA_ROOT"]).resolve()
if not QA_ROOT.name.startswith("exit-team-qa-"):
    raise RuntimeError("A dedicated exit-team-qa-* directory is required.")
QA_DATABASE = os.environ.get("TEAM_QA_DATABASE", "qa_team")
if not QA_DATABASE.startswith("qa_team"):
    raise RuntimeError("Only qa_team* fixture databases are permitted.")
DATABASES = {"default": {
    "ENGINE": "django.db.backends.postgresql", "NAME": QA_DATABASE,
    "HOST": "127.0.0.1", "PORT": os.environ.get("TEAM_QA_DB_PORT", "61360"),
    "USER": "postgres", "PASSWORD": "isolated_team_qa_only",
    "TEST": {"NAME": "test_" + QA_DATABASE},
}}
SECRET_KEY = "team-qa-isolated-fixture-signing-key-not-for-production"
DEBUG = False
ALLOWED_HOSTS = ["127.0.0.1", "localhost", "testserver"]
CACHES = {"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache", "LOCATION": str(QA_ROOT)}}
MEDIA_ROOT = QA_ROOT / "media"
EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
BALESOTOMATIS_API_KEY = ""
BALESOTOMATIS_NUMBER_ID = ""
ENABLE_WHATSAPP_IN_DEBUG = False
RESEND_API_KEY = ""
MIDTRANS_SERVER_KEY = ""
MIDTRANS_CLIENT_KEY = ""
CELERY_TASK_ALWAYS_EAGER = True
CELERY_BROKER_URL = "memory://"
CELERY_RESULT_BACKEND = "cache+memory://"
PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]
LOGGING = {"version": 1, "disable_existing_loggers": True, "handlers": {"null": {"class": "logging.NullHandler"}}, "root": {"handlers": ["null"]}}
