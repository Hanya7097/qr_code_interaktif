from pathlib import Path

admin = Path(__file__).resolve().parent
site = admin.parent / "public"
parts = (site / "assets/record-crypto.js", admin / "qrcode.js", admin / "admin.js")
bundle = "<script>\n" + "\n".join(part.read_text() for part in parts) + "\n</script>"
template = (admin / "index.html").read_text()
(admin / "Senyum-Ibu-Admin.html").write_text(template.replace("<!-- STANDALONE_SCRIPTS -->", bundle))
