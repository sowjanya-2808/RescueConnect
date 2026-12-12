import re

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
PHONE_REGEX = re.compile(r"^[+\d\s\-()]{7,25}$")

VALID_BLOOD_GROUPS = {"A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"}
VALID_RESOURCE_CATEGORIES = {
    "Hospital",
    "Shelter",
    "Blood Bank",
    "Food Distribution",
    "Rescue Team",
}
VALID_RESOURCE_AVAILABILITY = {"Available", "Limited", "Full", "Unavailable"}
VALID_EMERGENCY_TYPES = {
    "Flood",
    "Fire",
    "Earthquake",
    "Medical",
    "Building Collapse",
    "Cyclone",
    "Landslide",
    "Other",
}
VALID_SEVERITIES = {"Low", "Medium", "High", "Critical"}
VALID_REPORT_STATUSES = {"Pending", "In Progress", "Resolved", "Dismissed"}
VALID_SHELTER_STATUSES = {"Open", "Near Full", "Full", "Closed"}
VALID_VOLUNTEER_STATUSES = {"Available", "On Mission", "Unavailable"}
VALID_TASK_STATUSES = {"Open", "Assigned", "In Progress", "Completed"}
PUBLIC_REGISTRATION_ROLES = {"user", "volunteer"}


def is_valid_email(email: str) -> bool:
    return bool(email and EMAIL_REGEX.match(email.strip()))


def is_valid_phone(phone: str) -> bool:
    return bool(phone and PHONE_REGEX.match(phone.strip()))


def parse_float(value, default=None):
    if value is None or value == "":
        return default
    try:
        return float(value)
    except (TypeError, ValueError):
        return default


def parse_int(value, default=None):
    if value is None or value == "":
        return default
    try:
        return int(value)
    except (TypeError, ValueError):
        return default


def parse_bool(value, default=False) -> bool:
    if isinstance(value, bool):
        return value
    if isinstance(value, (int, float)):
        return bool(value)
    if isinstance(value, str):
        lowered = value.strip().lower()
        if lowered in {"true", "1", "yes", "on"}:
            return True
        if lowered in {"false", "0", "no", "off"}:
            return False
    return default


def clean_str(value, max_length=None) -> str:
    if value is None:
        return ""
    text = str(value).strip()
    if max_length and len(text) > max_length:
        return text[:max_length]
    return text
