"""Wandelt gesetzten Text in SVG-Pfade um (wie „In Pfade umwandeln“ in Illustrator).

Die Stellung jedes Buchstabens kommt aus dem Browser (export-logo.mjs misst sie), die Umrisse aus der Schriftdatei.
So stimmen Abstände und Unterschneidung genau mit dem PDF und dem PNG überein.
Braucht fontTools und brotli (für .woff2): python -m pip install fonttools brotli

Eingabe (stdin, JSON): {"ordner": "...", "dateien": {"Open Sans": ["opensans-latin.woff2", ...]},
                        "laeufe": [{"familie", "gewicht", "groesse", "farbe", "zeichen": [{"z", "x", "y"}]}]}
Ausgabe (stdout, JSON): {"pfade": ["<path .../>", ...]}
"""
import json
import pathlib
import sys

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

daten = json.load(sys.stdin)
ordner = pathlib.Path(daten["ordner"])
speicher = {}


def zahl(wert):
    return f"{wert:.2f}".rstrip("0").rstrip(".")


def schrift(datei, gewicht):
    """Lädt eine Schriftdatei und legt bei variablen Schriften das Gewicht fest"""
    schluessel = (datei, gewicht)
    if schluessel not in speicher:
        font = TTFont(ordner / datei)
        if "fvar" in font:
            achsen = {a.axisTag: a for a in font["fvar"].axes}
            ziel = {tag: a.defaultValue for tag, a in achsen.items()}
            if "wght" in achsen:
                ziel["wght"] = max(achsen["wght"].minValue, min(achsen["wght"].maxValue, gewicht))
            font = instancer.instantiateVariableFont(font, ziel)
        speicher[schluessel] = (font.getBestCmap(), font.getGlyphSet(), font["head"].unitsPerEm)
    return speicher[schluessel]


pfade = []
for lauf in daten["laeufe"]:
    dateien = daten["dateien"][lauf["familie"]]
    teile = []
    for z in lauf["zeichen"]:
        if not z["z"].strip():
            continue
        code = ord(z["z"])
        for datei in dateien:
            cmap, glyphen, einheiten = schrift(datei, lauf["gewicht"])
            if code in cmap:
                k = lauf["groesse"] / einheiten
                stift = SVGPathPen(glyphen, ntos=zahl)
                glyphen[cmap[code]].draw(TransformPen(stift, (k, 0, 0, -k, z["x"], z["y"])))
                teile.append(stift.getCommands())
                break
        else:
            sys.exit(f"Zeichen {z['z']!r} fehlt in {lauf['familie']}")
    pfade.append(f'<path fill="{lauf["farbe"]}" d="{" ".join(teile)}"/>')

json.dump({"pfade": pfade}, sys.stdout)
