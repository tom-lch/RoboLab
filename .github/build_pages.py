"""Package the course without copying third-party submodule contents."""
from pathlib import Path
import re
import shutil
import subprocess


def git(*args):
    return subprocess.check_output(["git", *args], text=True).strip()


site = Path("_site")
site.mkdir()
shutil.copy("index.html", site)
shutil.copy("LICENSE", site)
shutil.copytree("web", site / "web")

# Only the published copy uses GitHub links. Keep local, offline paths intact.
links = {}
for entry in git("ls-tree", "HEAD:books").splitlines():
    mode, kind, revision, path = entry.split(maxsplit=3)
    if kind != "commit":
        continue
    folder = f"books/{path}"
    url = git("config", "-f", ".gitmodules", f"submodule.{folder}.url")
    links[f"{folder}/"] = f"{url.removesuffix('.git')}/blob/{revision}/"

for script in (site / "web").glob("*.js"):
    source = script.read_text(encoding="utf-8")
    if "books/" not in source:
        continue
    # Fail the build if a lesson references an unknown submodule.
    source = re.sub(r"""(?<=["'`])books/[^/]+/""", lambda m: links[m[0]], source)
    script.write_text(source, encoding="utf-8")
