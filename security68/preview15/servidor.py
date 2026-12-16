from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from urllib.parse import urlsplit
from pathlib import Path
import mimetypes
site=Path(__file__).resolve().parent/'site'
names='index.html analytics694.js health68.js lifecycle696.js sw.js manifest.webmanifest icon-192.png icon-512.png ofertas.json itau_expansion.json tenpo_59.json locales.json campanas693.json estado.json itau_precision.json'.split()
assets={'/'+n:(site/n).read_bytes() for n in names}
assets['/']=assets['/index.html']
class Handler(BaseHTTPRequestHandler):
 def log_message(self,*args):pass
 def do_GET(self):
  path=urlsplit(self.path).path
  if path not in assets:
   self.send_error(404)
   return
  blob=assets[path]
  self.send_response(200)
  mime=mimetypes.guess_type(path)[0] if path!='/' else 'text/html'
  if path.endswith('webmanifest'):mime='application/manifest+json'
  self.send_header('Content-Type',(mime or 'application/octet-stream')+('; charset=utf-8' if path in ['/','/index.html'] else ''))
  self.send_header('Content-Length',str(len(blob)))
  self.send_header('Cache-Control','private, no-cache')
  self.send_header('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; worker-src 'self'; object-src 'none'; form-action 'none'; frame-ancestors 'none'; base-uri 'self'")
  self.send_header('Referrer-Policy','no-referrer')
  self.send_header('X-Content-Type-Options','nosniff')
  self.send_header('X-Robots-Tag','noindex, nofollow')
  self.send_header('Permissions-Policy','camera=(), microphone=(), geolocation=(), payment=()')
  self.end_headers()
  if self.command=='GET':self.wfile.write(blob)
 do_HEAD=do_GET
import ipaddress, socket, ssl, sys
import segno, webbrowser
networks=[ipaddress.ip_network(x) for x in ('10.0.0.0/8','172.16.0.0/12','192.168.0.0/16')]
def local(s):
 return any(ipaddress.ip_address(s) in net for net in networks)
ips=[ip for ip in socket.gethostbyname_ex(socket.gethostname())[2] if local(ip)]
print("IPv4 privadas detectadas:", *ips)
address=input("IPv4 del Wi-Fi de este PC (Enter para la primera): ").strip() or next(iter(ips),'')
if not address or not local(address): sys.exit("Usa la IPv4 privada del adaptador Wi-Fi. Consulta ipconfig.")
port=8443 if '--tls' in sys.argv else 8080
class Server(ThreadingHTTPServer):
 def verify_request(self,request,client_address):
  return local(client_address[0])
with Server((address,port),Handler) as server:
 scheme='http'
 if port==8443:
  ctx=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
  ctx.load_cert_chain('cert.pem','key.pem')
  server.socket=ctx.wrap_socket(server.socket,server_side=True)
  scheme='https'
 print("Abrir en Safari: %s://%s:%d/   Cerrar con Ctrl+C."%(scheme,address,port),flush=True)
 url=f'{scheme}://{address}:{port}/'
 # Only the PC sees the QR file. It is not on the HTTP allowlist.
 page=site.parent/'Abrir-iPhone.html'
 qr=segno.make_qr(url,error='M').svg_inline(scale=8,border=4)
 page.write_text(f'''<!doctype html><html lang="es"><meta charset="utf-8">
 <meta name="referrer" content="no-referrer"><title>SaleGo · RC17</title>
 <style>body{{background:#FAF6EE;color:#171719;text-align:center;font:18px system-ui}}
 svg{{padding:10px;background:white;max-width:88vw;height:auto}}a{{color:inherit;background:#F2D36B;padding:8px;border-radius:8px}}</style>
 <h1>SaleGo · RC17</h1><p>Conecta el iPhone al mismo Wi-Fi y apunta la cámara al código.</p>
 {qr}<p><a href="{url}">{url}</a></p><p>Solo para pruebas. Mantén abierta la ventana del servidor.</p></html>''',encoding='utf-8')
 if sys.platform=='win32':
  webbrowser.open(page.as_uri())
 try: server.serve_forever()
 except KeyboardInterrupt: pass
