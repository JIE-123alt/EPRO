"""Serve the portable CXE app on a laptop's private Wi-Fi network."""

import argparse
import shutil
import socket
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

app_file = Path(__file__).with_name("CXE.html")
if not app_file.is_file():
    # Existing installations can keep their original file URL and its browser storage.
    previous_file = Path(__file__).with_name("Tutu Desk.html")
    if previous_file.is_file():
        app_file = previous_file


class AppHandler(BaseHTTPRequestHandler):
    def serve_app(self, include_body):
        if urlsplit(self.path).path != "/":
            self.send_error(404)
            return
        with app_file.open("rb") as page:
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(app_file.stat().st_size))
            self.send_header("Cache-Control", "no-cache")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.end_headers()
            if include_body:
                try:
                    shutil.copyfileobj(page, self.wfile)
                except (BrokenPipeError, ConnectionResetError):
                    pass

    def do_GET(self):
        self.serve_app(True)

    def do_HEAD(self):
        self.serve_app(False)


def wifi_addresses():
    addresses = []
    # Selecting the default route does not send a packet to this address.
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as probe:
        try:
            probe.connect(("192.0.2.1", 9))
            addresses.append(probe.getsockname()[0])
        except OSError:
            pass
    try:
        addresses.extend(result[4][0] for result in socket.getaddrinfo(
            socket.gethostname(), None, family=socket.AF_INET
        ))
    except OSError:
        pass
    return [address for address in dict.fromkeys(addresses) if not address.startswith("127.")]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, metavar="PORT", default=4173)
    port = parser.parse_args().port
    if not 1 <= port <= 65535:
        parser.error("Choose a port between 1 and 65535.")
    if not app_file.is_file():
        raise SystemExit("Keep this launcher next to CXE.html in the extracted folder.")
    try:
        server = ThreadingHTTPServer(("0.0.0.0", port), AppHandler)
    except OSError as error:
        raise SystemExit(f"Could not start the app on port {port}. {error}") from error
    with server:
        print(f"On this laptop, open http://localhost:{port}/", flush=True)
        addresses = wifi_addresses()
        for address in addresses:
            print(f"On a phone connected to the same Wi-Fi, open http://{address}:{port}/", flush=True)
        if not addresses:
            print(f"On your phone, open the laptop's Wi-Fi IPv4 address using port {port}.", flush=True)
        print("Each browser saves its own work. Keep this window open. Press Ctrl+C to stop.", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
