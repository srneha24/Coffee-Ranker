import re

_APOSTROPHE_S_PATTERN = re.compile(r"(?<=\w)(['’])S\b")
_FRENCH_ELISION_PATTERN = re.compile(r"\b(D|L|Qu)(['’])(?=[A-ZÀ-ÖØ-Þ])")
_ORDINAL_SUFFIX_PATTERN = re.compile(r"(?<=\d)(St|Nd|Rd|Th)\b", re.IGNORECASE)
_SMORE_PATTERN = re.compile(r"\b(S['’])M(ores?)\b")
_WORD_PATTERN = re.compile(r"[^\W\d_]+")


def _lowercase_elision(match: re.Match[str]) -> str:
    return f"{match.group(1).lower()}{match.group(2)}"


def _should_preserve_uppercase(value: str) -> bool:
    if not value.isupper():
        return True
    multi_letter_words = [
        word for word in _WORD_PATTERN.findall(value) if len(word) >= 2
    ]
    return len(multi_letter_words) <= 1


def _restore_uppercase_words(original: str, formatted: str) -> str:
    original_words = iter(_WORD_PATTERN.findall(original))

    def replace_word(match: re.Match[str]) -> str:
        original_word = next(original_words)
        if len(original_word) >= 2 and original_word.isupper():
            return original_word
        return match.group(0)

    return _WORD_PATTERN.sub(replace_word, formatted)


def title_case(value: str) -> str:
    """Convert text to title case, handling apostrophes, elisions, ordinals, and acronyms."""
    titled_value = value.title()
    formatted = _APOSTROPHE_S_PATTERN.sub(r"\1s", titled_value)
    formatted = _FRENCH_ELISION_PATTERN.sub(_lowercase_elision, formatted)
    formatted = _SMORE_PATTERN.sub(r"\1m\2", formatted)
    if _should_preserve_uppercase(value):
        formatted = _restore_uppercase_words(value, formatted)
    return _ORDINAL_SUFFIX_PATTERN.sub(lambda match: match.group(1).lower(), formatted)
