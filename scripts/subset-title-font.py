"""Cut ZCOOL KuaiLe down to the characters the Chinese page titles use.

The whole face is 1.5 MB and only <h1> uses it, so the site ships a subset:
app/fonts/zcool-kuaile-titles.woff2, plus the list of characters in it,
app/fonts/zcool-kuaile-titles.txt. tests/app/self-hosted-fonts.test.ts fails
when a title needs a character that is not in the list. Then add the character
to the list and run:

  python scripts/subset-title-font.py path/to/ZCOOLKuaiLe-Regular.ttf

Needs fontTools and brotli. The face is from
https://github.com/googlefonts/zcool-kuaile (SIL Open Font License 1.1).
"""

import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

FONTS = Path(__file__).resolve().parent.parent / "app" / "fonts"
LIST = FONTS / "zcool-kuaile-titles.txt"
OUT = FONTS / "zcool-kuaile-titles.woff2"


def main() -> int:
    if len(sys.argv) != 2:
        print(__doc__)
        return 2
    chars = sorted(set(LIST.read_text(encoding="utf-8")) - set("\r\n "))
    font = TTFont(sys.argv[1])
    missing = [c for c in chars if ord(c) not in font.getBestCmap()]
    options = subset.Options()
    options.flavor = "woff2"
    options.layout_features = []
    options.hinting = False
    cutter = subset.Subsetter(options)
    cutter.populate(text="".join(chars))
    cutter.subset(font)
    subset.save_font(font, str(OUT), options)
    print(f"{OUT.name}: {len(chars) - len(missing)} characters, {OUT.stat().st_size / 1024:.0f} KB")
    if missing:
        print("not in the face, drawn in Noto Sans SC instead:", "".join(missing))
    return 0


if __name__ == "__main__":
    sys.exit(main())
