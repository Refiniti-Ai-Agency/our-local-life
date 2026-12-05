# Builds the standard guest lead pages (ourlocallife.com/<id>): hero, quote, "Is this you?" cards,
# then the shared connection form (assets/js/oll-connect.js) pre-selected for that guest.
import re, json, os
T = open('_backup_nov18/lead/tymbrea.html').read()
HEAD = T[:T.index('</head>')]
STYLE_FIX = ''
G = json.load(open('scripts/lead_pages.json'))
for slug, g in G.items():
    h = HEAD
    h = re.sub(r'<title>.*?</title>', f"<title>{g['title']} | Our Local Life</title>", h)
    h = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{g["desc"]}">', h)
    h = h.replace('https://ourlocallife.com/tymbrea', f'https://ourlocallife.com/{slug}')
    h = re.sub(r'<meta property="og:title" content="[^"]*">', f'<meta property="og:title" content="{g["title"]}">', h)
    h = re.sub(r'<meta property="og:description" content="[^"]*">', f'<meta property="og:description" content="{g["desc"]}">', h)
    h = re.sub(r'<meta property="og:image" content="[^"]*">', f'<meta property="og:image" content="https://ourlocallife.com{g["img"]}">', h)
    b2 = (f'<a class="btn line" href="{g["btn2"][0]}" target="_blank" rel="noopener">{g["btn2"][1]}</a>' if g.get('btn2')
          else f'<a class="btn line" href="{g["story"]}">Read the story</a>')
    cards = ''.join(
        f'<div class="card"><h3>{c[0]}</h3><p>{c[1]}</p><a href="{c[2]}"' + (' target="_blank" rel="noopener"' if c[2].startswith('http') else '') + f'>{c[3]}</a></div>'
        for c in g['cards'])
    body = f'''</head>
<body>
<header><div class="wrap"><a class="brand" href="/">Our Local Life</a><a class="navlink" href="{g['story']}">Read the story</a></div></header>
<main>
<section class="wrap hero">
  <div>
    <span class="kicker">{g['kicker']}</span>
    <h1 style="margin-top:16px">{g['h1']}</h1>
    <p class="lede">{g['lede']}</p>
    <div class="btns"><a class="btn solid" href="#oll-connect">Talk with {g['first']}</a>{b2}</div>
  </div>
  <div class="photo"><img src="{g['img']}" alt="{g['alt']}"></div>
</section>
<section class="quote"><div class="wrap"><p>{g['quote']}</p><cite>{g['cite']}</cite></div></section>
<section class="wrap pad">
  <span class="kicker">Is this you?</span>
  <h2 style="margin-top:14px;max-width:18em">{g['isyou']}</h2>
  <div class="three">{cards}</div>
</section>
</main>

<footer><div class="wrap"><span>&copy; <span id="yr"></span> Our Local Life Magazine · Scottsdale, AZ</span><span><a href="/">www.OurLocalLife.com</a> · <a href="/privacy.html">Privacy</a></span></div></footer>
<script>document.getElementById('yr').textContent=new Date().getFullYear();
document.addEventListener('oll:form-sent',function(e){{try{{fbq('track','Lead',{{content_name:'{g['first']} connection'}})}}catch(x){{}}try{{gtag('event','generate_lead',{{method:'connection_request',guest:'{slug}'}})}}catch(x){{}}}});</script>
<script src="/assets/data/ghl-config.js"></script><script src="/assets/js/ghl-forms.js"></script>
<script src="/assets/data/oll-connections.js" data-oll-connect="1"></script><script src="/assets/js/oll-connect.js" data-oll-connect="1"></script>
</body>
</html>
'''
    open(f'{slug}.html', 'w').write(h + body)
    print('built', slug)
