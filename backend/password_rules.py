"""Şifre kuralları: uzunluk ve en kolay tahmin edilen şifrelerin reddi."""

from typing import Optional

PASSWORD_MIN, PASSWORD_MAX = 8, 128
SEQUENCES = ("01234567890123456789", "98765432109876543210", "abcdefghijklmnopqrstuvwxyz", "qwertyuiopasdfghjklzxcvbnm")
COMMON = frozenset("""
password password1 password12 password123 passw0rd p@ssw0rd parola123 parola1234 parolam1 sifre123 sifre1234 sifre12345
şifre123 şifre1234 sifremyok sifrem123 qwerty12 qwerty123 qwerty1234 1q2w3e4r 1q2w3e4r5t 1qaz2wsx abc12345 abcd1234
asdf1234 iloveyou iloveyou1 sunshine princess football baseball superman welcome1 admin123 admin1234 administrator
letmein1 trustno1 whatever dragon123 monkey123 istanbul istanbul34 istanbul1 ankara06 turkiye1 türkiye1 turkiye1923
turkiye123 galatasaray galatasaray1 galatasaray1905 fenerbahce fenerbahce1 fenerbahce1907 besiktas besiktas1903
trabzonspor trabzon61 canimsin askimsin seniseviyorum seviyorum123 kokunubul kokunubul1 kokunubul123 11223344 12341234
123123123 123321123 147258369 159357123 19231923 19051905 19071907 12344321 a1234567 a12345678 aa123456 123456aa 123456789a
""".split())


def password_problem(password: str, *personal: str) -> Optional[str]:
    """Şifre kabul edilemezse nedenini, uygunsa None döndürür."""
    if len(password) < PASSWORD_MIN:
        return f"Şifren en az {PASSWORD_MIN} karakter olmalı."
    lowered = password.casefold()
    if lowered in COMMON or len(set(lowered)) < 3 or any(lowered in line for line in SEQUENCES):
        return "Bu şifre çok kolay tahmin edilir. Birkaç kelimeyi yan yana yazmayı dene."
    if lowered in {value.casefold() for value in personal if value}:
        return "Şifren adınla veya e-postanla aynı olmasın."
    return None
