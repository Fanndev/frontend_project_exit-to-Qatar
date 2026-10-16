"""Disposable structured-report QA only; no development database/providers."""
from qa_team.settings import *  # noqa: F403

# The task tests report authorization, not application-wide request throttling.
REST_FRAMEWORK = {**REST_FRAMEWORK, "DEFAULT_THROTTLE_CLASSES": []}  # noqa: F405
