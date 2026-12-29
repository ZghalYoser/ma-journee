import base64
from playwright.sync_api import sync_playwright
t=base64.b64encode(open('public/img/g-tulipe.webp','rb').read()).decode()
with sync_playwright() as p:
    b=p.chromium.launch()
    for n,s,k in(('icon-180',180,.74),('icon-192',192,.74),('icon-512',512,.74),('icon-maskable-512',512,.58)):
        g=b.new_page(viewport={'width':s,'height':s});g.set_content(f'<body style="margin:0;display:grid;place-items:center;height:100vh;background:radial-gradient(circle at 50% 42%,#FFF6FA,#F9CFE0)"><img style="height:{k*100}%" src="data:image/webp;base64,{t}">');g.wait_for_timeout(200);g.screenshot(path=f'public/icons/{n}.png')
    b.close()
