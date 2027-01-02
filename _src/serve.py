#!/usr/bin/env python3
"""Sirve los entornos locales de Hostiq."""
import argparse
import io
import subprocess
import sys
import tempfile
import zipfile
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Lock
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent.parent
PORTS = {"local": 8480, "dev": 8580, "staging": 8680}


def build(directory):
    subprocess.run([sys.executable, "_src/build.py"], cwd=directory, check=True)


class DevelopmentHandler(SimpleHTTPRequestHandler):
    build_lock = Lock()

    def do_GET(self):
        path = urlsplit(self.path).path
        if not path.endswith(("/", ".html")):
            super().do_GET()
            return
        with self.build_lock:
            try:
                build(self.directory)
            except subprocess.CalledProcessError:
                self.send_error(500, "Falló la compilación. Consulta la terminal.")
                return
            super().do_GET()


def serve(mode, directory):
    handler = DevelopmentHandler if mode == "dev" else SimpleHTTPRequestHandler
    port = PORTS[mode]
    with ThreadingHTTPServer(("127.0.0.1", port), partial(handler, directory=directory)) as server:
        print(f"Hostiq {mode}: http://127.0.0.1:{port} ({directory})", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=PORTS)
    parser.add_argument("--ref", help="Rama o commit para staging (por defecto, HEAD)")
    args = parser.parse_args()
    if args.mode != "staging":
        if args.ref is not None:
            parser.error("--ref solo se admite en staging")
        serve(args.mode, ROOT)
        return

    ref = args.ref if args.ref is not None else "HEAD"
    commit = subprocess.check_output(
        ["git", "rev-parse", "--verify", "--end-of-options", f"{ref}^{{commit}}"],
        cwd=ROOT, text=True,
    ).strip()
    archive = subprocess.check_output(["git", "archive", "--format=zip", commit], cwd=ROOT)
    with tempfile.TemporaryDirectory(prefix="hostiq-staging-") as directory:
        with zipfile.ZipFile(io.BytesIO(archive)) as snapshot:
            snapshot.extractall(directory)
        print(f"Hostiq staging · {ref} · {commit[:12]}", flush=True)
        build(directory)
        serve("staging", directory)


if __name__ == "__main__":
    main()
