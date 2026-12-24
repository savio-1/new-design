"""Home page patch: the two build cards are raised the way the design system raises a
surface (--shadow-pop, a hairline edge in light mode). Nothing else on the home page changes.

PAIRS is a list of (old, new) text replacements on the decoded index.html. The build
applies them, and the live artifact gets the same pairs through cq-filters.js.
"""

CARD_OLD = """.hero-card { box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .06); }
:root[data-mode="light"] .hero-card { box-shadow: none; }"""

CARD_NEW = """.hero-card { box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .06), var(--shadow-pop); }
:root[data-mode="light"] .hero-card { border-color: var(--strokes-line-1); box-shadow: var(--shadow-pop); }
.hero-cardwrap:is(:hover, :focus-within) .hero-card, :root[data-mode="light"] .hero-cardwrap:is(:hover, :focus-within) .hero-card { border-color: var(--blue-600); box-shadow: var(--shadow-modal), var(--shadow-pop); }"""

PAIRS = [(CARD_OLD, CARD_NEW)]


def apply(s, sub, p):
    for a, b in PAIRS:
        s = sub(s, a, b, p)
    return s
