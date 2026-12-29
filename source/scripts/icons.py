import base64
from playwright.sync_api import sync_playwright
t=base64.b64encode(open('public/img/g-tulipe.webp','rb').read()).decode()
with sync_playwright() as p:
    b=p.chromium.launch()
    for n,s,k in(('icon-180',180,.74),('icon-192',192,.74),('icon-512',512,.74),('icon-maskable-512',512,.58)):
        g=b.new_page(viewport={'width':s,'height':s});g.set_content(f'<body style="margin:0;height:100vh;overflow:hidden;position:relative;background:linear-gradient(160deg,#FCE0ED,#F2A9C8)"><img style="position:absolute;height:{k*192:.0f}%;left:50%;top:{50-k*31:.0f}%;transform:translateX(-50%);filter:drop-shadow(0 {s*.012:.1f}px {s*.02:.1f}px #8A3F6055)" src="data:image/webp;base64,{t}">');g.wait_for_timeout(200);g.screenshot(path=f'public/icons/{n}.png')
    b.close()
