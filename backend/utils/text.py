import re

_APOSTROPHE_S_PATTERN = re.compile(r"(?<=\w)(['’])S\b")
_FRENCH_ELISION_PATTERN = re.compile(r"\b(D|L|Qu)(['’])(?=[A-ZÀ-ÖØ-Þ])")


def _lowercase_elision(match: re.Match[str]) -> str:
    return f"{match.group(1).lower()}{match.group(2)}"


def title_case(value: str) -> str:
    """Convert text to title case while preserving apostrophe-'s' and French elisions."""
    titled_value = value.title()
    without_capital_s = _APOSTROPHE_S_PATTERN.sub(r"\1s", titled_value)
    return _FRENCH_ELISION_PATTERN.sub(_lowercase_elision, without_capital_s)
