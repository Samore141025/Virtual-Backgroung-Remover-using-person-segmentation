import http.server
import socketserver
import webbrowser
import threading
import time
import os
import sys

# Extremely robust port selection
def start_studio():
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    
    Handler = http.server.SimpleHTTPRequestHandler
    # Disable caching
    Handler.extensions_map.update({
        '.js': 'application/javascript',
        '.css': 'text/css',
    })

    # Try different ports if 8000 is blocked
    port_to_try = 8000
    httpd = None
    
    while port_to_try < 8100:
        try:
            # Using "" (all interfaces) or "localhost"
            httpd = socketserver.TCPServer(("", port_to_try), Handler)
            break
        except OSError:
            port_to_try += 1
            
    if not httpd:
        print("Error: Could not find any open port between 8000-8100.")
        return

    print("-" * 40)
    print(f"Virtual Studio PRO is LIVE")
    print(f"URL: http://localhost:{port_to_try}")
    print("-" * 40)
    print("Opening browser...")
    
    # Start server in a background thread
    server_thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    server_thread.start()
    
    time.sleep(1)
    webbrowser.open(f"http://localhost:{port_to_try}")
    
    print("Press Ctrl+C to stop the server.")
    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        print("\nShutting down...")
        httpd.shutdown()
        sys.exit(0)

if __name__ == "__main__":
    start_studio()
