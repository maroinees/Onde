"""Créer une version autonome du comparateur, sans service en ligne."""
from pathlib import Path
from base64 import b64encode
import json
import re

ROOT = Path(__file__).resolve().parent

def lire(nom):
    return (ROOT / nom).read_text(encoding="utf-8")

def b64(nom):
    return b64encode((ROOT / nom).read_bytes()).decode("ascii")

def produire():
    html = lire("index.html")
    css = lire("style.css")
    for p in (ROOT / "assets").iterdir():
        if p.suffix not in {".woff2", ".svg"}:
            continue
        mime = "font/woff2" if p.suffix == ".woff2" else "image/svg+xml"
        nom = "assets/" + p.name
        valeur = "data:" + mime + ";base64," + b64(nom)
        html, css = html.replace(nom, valeur), css.replace(nom, valeur)
    html = re.sub(r'<link\s+rel="stylesheet"\s+href="style.css"\s*/?>',
                  lambda _: "<style>" + css + "</style>", html)
    scripts = re.findall(r'<script defer src="([^"]+)"></script>', html)
    assert len(scripts) == 4
    html = re.sub(r'<script defer src="([^"]+)"></script>', "", html)
    pdf = {nom: b64(f"catalogues/{nom}.pdf") for nom in ("iam","inwi","orange")}
    base = """const PDF_INCLUS = {};
for (const [cle,donnees] of Object.entries(__BASE__)) {
  const bits=Uint8Array.from(atob(donnees), c => c.charCodeAt(0));
  PDF_INCLUS[cle]=URL.createObjectURL(new Blob([bits], {type:"application/pdf"}));
}
""".replace("__BASE__", json.dumps(pdf))
    code = "\n".join("<script>"+s+"</script>" for s in [base]+[lire(f) for f in scripts])
    droits = "\n".join(p.read_text(encoding="utf8") for p in sorted((ROOT/"assets").glob("*.txt")))
    html = html.replace("</body>",code+"\n<script type=\"text/plain\" id=\"licences\">"+droits+"</script></body>")
    assert '<script defer src=' not in html and 'href="style.css"' not in html
    return html

if __name__ == "__main__":
    dest = ROOT / "Onde.html"
    dest.write_text(produire(), encoding="utf-8")
    print(dest)
