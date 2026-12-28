from pathlib import Path
import json

here = Path(__file__).resolve().parent
root = here.parent

def bundle(template):
    paths = {f"./{p.stem}": p for p in (root/"vendor/QRCode").glob("*.js")}
    paths["./vendor/QRCode"] = paths.pop("./index")
    paths.update({f"./{x}": root/(x+".js") for x in ("public/data", "game", "rooms")})
    code = []
    for key, path in paths.items():
        code.append("modules[%s] = function(require,module){\n%s\n};" %
                    (json.dumps(key), path.read_text(encoding="utf8")))
    return template.read_text(encoding="utf8").replace("// BUNDLED_MODULES", "\n".join(code))


