# Draws the app icon as SVG (an adapter chip with pins and two radio arcs, orange on dark) and renders the PNGs with
# headless Chrome. Run on macOS: python3 tools/icon.py
import os, subprocess, tempfile

BG, FG = '#14171c', '#e8a33d'
CHROME = os.environ.get('CHROME', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')

def glyph(scale):
    # drawn on a 1024 grid around the centre, scaled about the centre
    g = f'''
    <rect x="280" y="380" width="380" height="380" rx="56" fill="none" stroke="{FG}" stroke-width="44"/>
    {''.join(f'<line x1="190" y1="{y}" x2="280" y2="{y}" stroke="{FG}" stroke-width="40" stroke-linecap="round"/>'
             f'<line x1="660" y1="{y}" x2="750" y2="{y}" stroke="{FG}" stroke-width="40" stroke-linecap="round"/>' for y in (470, 570, 670))}
    <circle cx="380" cy="660" r="44" fill="{FG}"/>
    <path d="M 620 250 A 150 150 0 0 1 770 400" fill="none" stroke="{FG}" stroke-width="44" stroke-linecap="round"/>
    <path d="M 620 140 A 260 260 0 0 1 880 400" fill="none" stroke="{FG}" stroke-width="44" stroke-linecap="round"/>'''
    return f'<g transform="translate(512 512) scale({scale}) translate(-512 -490)">{g}</g>'

def svg(bg, scale):
    back = f'<rect width="1024" height="1024" fill="{bg}"/>' if bg else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">{back}{glyph(scale)}</svg>'

def render(markup, size, out):
    with tempfile.TemporaryDirectory() as d:
        html = os.path.join(d, 'i.html')
        open(html, 'w').write(f'<html><body style="margin:0;background:transparent">'
                              f'<div style="width:{size}px;height:{size}px">{markup.replace("width=\"1024\" height=\"1024\"", f"width=\"{size}\" height=\"{size}\"")}</div></body></html>')
        subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', f'--user-data-dir={d}/p',
                        '--default-background-color=00000000', f'--window-size={size},{size}', f'--screenshot={os.path.abspath(out)}',
                        'file://' + html], check=True, capture_output=True)

os.makedirs('assets', exist_ok=True)
render(svg(BG, 0.92), 1024, 'assets/icon.png')
render(svg(None, 0.62), 1024, 'assets/adaptive-icon.png')
render(svg(None, 0.9), 512, 'assets/splash-icon.png')
# App Store icon may not have an alpha channel
subprocess.run(['sips', '-s', 'format', 'jpeg', 'assets/icon.png', '--out', os.path.join(tempfile.gettempdir(), 'mc-icon.jpg')], check=True, capture_output=True)
subprocess.run(['sips', '-s', 'format', 'png', os.path.join(tempfile.gettempdir(), 'mc-icon.jpg'), '--out', 'assets/icon.png'], check=True, capture_output=True)
