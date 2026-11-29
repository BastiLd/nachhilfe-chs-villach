"""Wandelt jedes Logo-PDF im Ordner in ein SVG um, Schrift als Pfade (wie „In Pfade umwandeln“ in Illustrator)."""
import pathlib
import re
import sys

import fitz

ziel = pathlib.Path(sys.argv[1])
for pdf in sorted(ziel.glob("*.pdf")):
    doc = fitz.open(pdf)
    seite = doc[0]
    svg = seite.get_svg_image(text_as_path=True)
    # Weiße Seitenfläche entfernen, falls PyMuPDF eine einzeichnet (Hintergrund soll transparent sein)
    svg = re.sub(r'<rect[^>]*fill="#ffffff"[^>]*width="100%"[^>]*/>', "", svg)
    pdf.with_suffix(".svg").write_text(svg, encoding="utf-8")
    hat_text = "<text" in svg
    print("svg", pdf.with_suffix(".svg").name, "(Text noch als Schrift!)" if hat_text else "(Schrift in Pfaden)")
