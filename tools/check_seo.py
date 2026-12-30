#!/usr/bin/env python3
"""Dependency-free checks for canonical pages, responsive assets and discovery files."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlparse,unquote,urljoin
import json,sys,xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[1];ORIGIN='https://archvizdamian.com'
class Page(HTMLParser):
 def __init__(self,path):
  super().__init__(convert_charrefs=True);self.path=path;self.tags=[];self.title='';self.h1=0;self.capture=None;self.scripts=[];self.language=None;self.ids=set();self.feed(path.read_text(encoding='utf-8'))
 def handle_starttag(self,tag,attrs):
  a=dict(attrs);self.tags.append((tag,a))
  if tag=='html':self.language=a.get('lang')
  if a.get('id'):self.ids.add(a['id'])
  if tag=='title':self.capture='title'
  if tag=='h1':self.h1+=1
  if tag=='script' and a.get('type')=='application/ld+json':self.capture='json';self.scripts.append('')
 def handle_endtag(self,tag):
  if tag in ('title','script'):self.capture=None
 def handle_data(self,data):
  if self.capture=='title':self.title+=data
  if self.capture=='json':self.scripts[-1]+=data
 def metas(self,name):return [a['content'] for t,a in self.tags if t=='meta' and a.get('name')==name and 'content' in a]
 def links(self,rel):return [a for t,a in self.tags if t=='link' and a.get('rel')==rel]
def canonical(path):
 rel=path.relative_to(ROOT).as_posix();return ORIGIN+('/' if rel=='index.html' else '/'+rel.removesuffix('index.html'))
def local_file(url,base):
 u=urlparse(urljoin(base,url))
 if u.scheme not in ('http','https') or u.netloc!=urlparse(ORIGIN).netloc:return None
 p=(ROOT/unquote(u.path).lstrip('/'))
 if p.is_dir():p=p/'index.html'
 return p
pages=[Page(p) for p in [ROOT/'index.html',*sorted(ROOT.glob('projects/*/index.html')),*sorted(ROOT.glob('services/*/index.html')),ROOT/'sl/index.html',ROOT/'hr/index.html',ROOT/'apps/index.html',ROOT/'sl/apps/index.html',ROOT/'hr/apps/index.html',ROOT/'de/apps/index.html']]
errors=[];titles=set();image_count=0;link_count=0
for p in pages:
 base=canonical(p.path)
 def require(ok,message):
  if not ok:errors.append(str(p.path.relative_to(ROOT))+': '+message)
 require(p.h1==1,'expected one H1');require(10<=len(p.title)<=100,'missing or unsuitable title');require(p.title not in titles,'duplicate title');titles.add(p.title)
 require(len(p.metas('description'))==1 and 60<=len(p.metas('description')[0])<=300,'expected one useful meta description')
 require(len(p.metas('robots'))==1 and 'noindex' not in p.metas('robots')[0] and 'index' in p.metas('robots')[0],'canonical page must allow indexing')
 require(len(p.links('canonical'))==1 and p.links('canonical')[0].get('href')==base,'incorrect or duplicate canonical')
 require(len(p.scripts)==1,'expected one consistent JSON-LD graph')
 for script in p.scripts:
  try:
   data=json.loads(script);require(data.get('@context')=='https://schema.org' and bool(data.get('@graph')),'invalid structured-data graph')
  except ValueError:require(False,'invalid JSON-LD')
 for t,a in p.tags:
  if t=='img' and a.get('src'):
   image_count+=1;require(bool(a.get('alt')),'content image needs descriptive alt');require(a.get('width','').isdigit() and a.get('height','').isdigit(),'image dimensions missing');require(a.get('loading') in ('eager','lazy'),'loading policy missing');require(bool(a.get('srcset')) and bool(a.get('sizes')),'responsive candidates missing')
   for item in a.get('srcset','').split(','):
    parts=item.strip().rsplit(' ',1)
    if len(parts)!=2:require(False,'invalid srcset candidate');continue
    target=local_file(parts[0],base);require(target is not None and target.is_file(),'missing responsive image '+parts[0]);require(parts[1].endswith('w') and parts[1][:-1].isdigit(),'invalid width descriptor')
  for key in ['href','src']:
   value=a.get(key)
   if not value or value.startswith(('mailto:','tel:','data:','javascript:')):continue
   target=local_file(value,base)
   if target is not None:
    link_count+=1;require(target.is_file(),'missing internal resource '+value)
 if p.path.parent.name=='apps':
  alt={x.get('hreflang'):x.get('href') for x in p.links('alternate') if x.get('hreflang')}
  require(alt=={k:ORIGIN+('/apps/' if k in ('en','x-default') else '/'+k+'/apps/') for k in ('en','sl','hr','de','x-default')},'incorrect app language alternates')
  require({'parcel-studio','groundproof'}<=p.ids,'app sections missing')
 # Main landing pages must advertise reciprocal, real language URLs.
 if base in [ORIGIN+'/',ORIGIN+'/sl/',ORIGIN+'/hr/']:
  alts={x.get('hreflang'):x.get('href') for x in p.links('alternate') if x.get('hreflang')}
  require(alts=={'en':ORIGIN+'/','sl':ORIGIN+'/sl/','hr':ORIGIN+'/hr/','x-default':ORIGIN+'/'},'incorrect language alternates')
ns={'s':'http://www.sitemaps.org/schemas/sitemap/0.9','i':'http://www.google.com/schemas/sitemap-image/1.1'}
try:
 tree=ET.parse(ROOT/'sitemap.xml');urls=[x.text for x in tree.findall('s:url/s:loc',ns)]
 if set(urls)!={canonical(p.path) for p in pages} or len(urls)!=len(set(urls)):errors.append('sitemap.xml: missing, duplicate or noncanonical page')
 for im in tree.findall('s:url/i:image/i:loc',ns):
  target=local_file(im.text,ORIGIN+'/')
  if target is None or not target.is_file():errors.append('sitemap.xml: missing image '+str(im.text))
except (ET.ParseError,FileNotFoundError) as e:errors.append('sitemap.xml: '+str(e))
robots=(ROOT/'robots.txt').read_text(encoding='utf-8')
if 'Sitemap: '+ORIGIN+'/sitemap.xml' not in robots:errors.append('robots.txt: sitemap not advertised')
if '\nDisallow: /\n' in robots:errors.append('robots.txt: entire site is blocked')
if not (ROOT/'google52e99f98d67bc5f5.html').is_file():errors.append('Google ownership verification file missing')
if 'noindex' not in (ROOT/'404.html').read_text(encoding='utf-8'):errors.append('404 page should not be indexed')
if errors:
 print('\n'.join(errors));sys.exit(1)
print(json.dumps({'status':'passed','canonical_pages':len(pages),'responsive_image_instances':image_count,'local_resource_references':link_count,'sitemap_urls':len(urls)}))
