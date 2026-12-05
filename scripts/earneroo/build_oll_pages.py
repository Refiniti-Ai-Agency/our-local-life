import re,sys,os
root=sys.argv[1]; here=os.path.dirname(os.path.abspath(__file__))
tpl=open(os.path.join(root,'pages/stories/dustin-defrates-building-people-places-purpose.html')).read()
i=tpl.find('<main'); j=tpl.find('</main>')+len('</main>')
def page(main,title,desc,url,img,rel):
    s=tpl[:i]+main+tpl[j:]
    s=re.sub(r'<title>.*?</title>','<title>'+title+'</title>',s,flags=re.S)
    s=re.sub(r'(<meta\s+name="description"\s+content=")[^"]*"',r'\g<1>'+desc+'"',s)
    for p in ('og:title','twitter:title'):
        s=re.sub(r'((?:property|name)="'+p+r'"\s+content=")[^"]*"',r'\g<1>'+title+'"',s)
    for p in ('og:description','twitter:description'):
        s=re.sub(r'((?:property|name)="'+p+r'"\s+content=")[^"]*"',r'\g<1>'+desc+'"',s)
    for p in ('og:image','twitter:image'):
        s=re.sub(r'((?:property|name)="'+p+r'"\s+content=")[^"]*"',r'\g<1>'+img+'"',s)
    s=re.sub(r'(<link\s+rel="canonical"\s+href=")[^"]*"',r'\g<1>'+url+'"',s)
    s=re.sub(r'(property="og:url"\s+content=")[^"]*"',r'\g<1>'+url+'"',s)
    s=s.replace('<meta name="oll:date" content="2026-01-24" />','<meta name="oll:date" content="2026-12-01" />')
    if rel!='../../': s=s.replace('href="../../','href="'+rel).replace("href='../../","href='"+rel).replace('src="../../','src="'+rel)
    return s
img='https://ourlocallife.com/assets/reels/hire-my-kids-05-cover.jpg'
st=page(open(os.path.join(here,'story-main.html')).read(),'The Free Tool a Single Dad Built Out of Necessity | Curated Story',
 'How Dustin DeFrates turned a simple house rule into Earneroo, a free jobs-and-pay app for kids.','https://ourlocallife.com/stories/earneroo',img,'../../')
open(os.path.join(root,'pages/stories/earneroo-a-single-dads-necessity.html'),'w').write(st)
su=page(open(os.path.join(here,'signup-main.html')).read(),'Get Earneroo Free | Our Local Life',
 'Sign up free for Earneroo, the jobs-and-pay app for kids built by a single dad. No ads, no subscription.','https://ourlocallife.com/earneroo/signup',img,'/')
os.makedirs(os.path.join(root,'earneroo/signup'),exist_ok=True)
open(os.path.join(root,'earneroo/signup/index.html'),'w').write(su)
print('ok',len(st),len(su))
