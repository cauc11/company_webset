import copy
import json
import posixpath
import tempfile
import unittest
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse
from xml.etree import ElementTree as ET

import seo

ROOT=Path(__file__).resolve().parent

class Page(HTMLParser):
    def __init__(self,source):
        super().__init__();self.links=[];self.anchors=[];self.text=[];self.lang='';self.feed(source)
    def handle_starttag(self,tag,attrs):
        attrs=dict(attrs)
        if tag=='link': self.links.append(attrs)
        if tag=='a': self.anchors.append(attrs)
        if tag=='html': self.lang=attrs['lang']
    def handle_data(self,value): self.text.append(value)

class SEOTests(unittest.TestCase):
    def setUp(self):
        self.data=json.loads((ROOT/'data/published.json').read_text(encoding='utf-8'))
        self.data['site']['publicUrl']='https://example.org/company'
        self.translations=json.loads((ROOT/'data/translations.json').read_text(encoding='utf-8'))
        self.files=seo.build(self.data,self.translations)
        visible=sum(a['visible'] for a in self.data.get('guides',[]))
        self.localized_count=3*(3+len(self.data['products'])+len(self.data['categories'])+
                                (visible+1 if visible else 0))
    def test_home_metadata_is_localized_and_separate_from_hero(self):
        site=self.data['site']
        site.pop('homeSeo',None)
        original=seo.build(self.data,self.translations)
        site['homeSeo']={'zh':{'title':'测试品牌｜产品 & 服务','description':'供应 "定制" <产品>','brandLine':'测试品牌 · TEST'}}
        files=seo.build(self.data,self.translations)
        self.assertEqual({k for k in files if files[k]!=original[k]}, {'index.html','zh/index.html'})
        for name in ('index.html','zh/index.html'):
            page=files[name]
            self.assertIn('<title>测试品牌｜产品 &amp; 服务</title>',page)
            self.assertIn('property="og:title" content="测试品牌｜产品 &amp; 服务"',page)
            for key in ('name="description"','property="og:description"'):
                self.assertIn(key+' content="供应 &quot;定制&quot; &lt;产品&gt;"',page)
            self.assertIn('<h1>'+seo.esc(site['heroTitle']['zh'])+'</h1>',page)
            self.assertIn('测试品牌 · TEST</span>',page)

    def test_localized_pages_and_reciprocal_links(self):
        localized=[name for name in self.files if name.split('/')[0] in seo.LANGS]
        self.assertEqual(len(localized),self.localized_count)
        for name in localized:
            page=Page(self.files[name]);lang=name.split('/')[0]
            self.assertEqual(page.lang,lang)
            canonical=[l['href'] for l in page.links if l.get('rel')=='canonical']
            self.assertEqual(canonical,['https://example.org/company/'+name])
            alternatives=[l for l in page.links if l.get('rel')=='alternate']
            self.assertEqual({l['hreflang'] for l in alternatives},{'zh','en','ru','x-default'})
            for alt in alternatives:
                target=alt['href'].removeprefix('https://example.org/company/')
                self.assertIn(target,self.files)
                self.assertIn(canonical[0],self.files[target])
            for link in page.anchors:
                url=urlparse(link.get('href',''))
                if not url.scheme and url.path:
                    target=posixpath.normpath(posixpath.join(posixpath.dirname(name),url.path))
                    self.assertIn(target,self.files,(name,target))
            self.assertNotIn('name="robots" content="noindex',self.files[name])
    def test_product_body_and_metadata_without_javascript(self):
        for p in self.data['products']:
            for lang in seo.LANGS:
                source=self.files[lang+'/'+seo.filename('products'[:-1],p['id'])]
                page=Page(source)
                self.assertIn(seo.tr(p['name'],lang),''.join(page.text))
                self.assertIn('<table>',source)
                self.assertIn('name="description"',source)
                self.assertNotIn('js/site.js',source)
        self.data['products'][0]['name']['en']='<script>alert("x")</script>'
        source=seo.build(self.data,self.translations)['en/'+seo.filename('product',self.data['products'][0]['id'])]
        self.assertNotIn('<script>alert',source)
        self.assertIn('&lt;script&gt;',source)
    def test_sitemap_and_unconfigured_domain(self):
        tree=ET.fromstring(self.files['sitemap.xml'])
        urls=[el.text for el in tree.iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')]
        self.assertEqual(len(urls),len(set(urls)))
        self.assertEqual(len(urls),self.localized_count)
        self.assertIn('Sitemap: https://example.org/company/sitemap.xml',self.files['robots.txt'])
        self.data['site']['publicUrl']=''
        files=seo.build(self.data,self.translations)
        self.assertNotIn('sitemap.xml',files)
        self.assertIn('noindex,follow',files['en/index.html'])
        self.assertNotIn('rel="canonical"',files['en/index.html'])
    def test_deleted_product_and_old_sitemap_removed(self):
        with tempfile.TemporaryDirectory() as folder:
            root=Path(folder);(root/'data').mkdir();(root/'data/translations.json').write_text(json.dumps(self.translations),encoding='utf-8')
            seo.publish(root,self.data)
            old=self.data['products'].pop();self.data['site']['publicUrl']=''
            for guide in self.data.get('guides',[]):
                guide['productIds']=[p for p in guide['productIds'] if p!=old['id']]
            seo.publish(root,self.data)
            self.assertFalse((root/'en'/seo.filename('product',old['id'])).exists())
            self.assertFalse((root/'sitemap.xml').exists())
    def test_safe_stable_paths_and_bad_domain(self):
        self.assertNotEqual(seo.filename('product','A/B'),seo.filename('product','A-B'))
        for identifier in ['../escape','中文编号','A/B']:
            self.assertNotIn('/',seo.filename('product',identifier))
        for bad in ['http://example.com','https://example.com/?x=1','https://u:p@example.com','https://example.com/#test']:
            with self.assertRaises(ValueError): seo.base_url({'publicUrl':bad})

    def test_social_pages(self):
        site=self.data["site"]
        site["facebook"]="https://www.facebook.com/profile.php?id=123"
        pages=seo.build(self.data,self.translations)
        for lang in seo.LANGS:
            home=pages[lang+"/index.html"]
            entity=json.loads(home.split('application/ld+json">')[1].split("</script>")[0])
            self.assertEqual(entity["sameAs"],[site["facebook"]])
            contact=pages[lang+"/contact.html"]
            self.assertEqual(contact.count('href="'+site["facebook"]+'"'),2)
            self.assertNotIn("meta-consent.js",home)
            for product in self.data["products"]:
                detail=pages[lang+"/"+seo.filename("product",product["id"])]
                jpg=seo.share_image(product["image"])
                self.assertIn('property="og:image" content="'+site["publicUrl"]+'/'+jpg+'"',detail)
        for bad in ("","javascript:alert(1)","https://facebook.com.example.org/bad","https://facebook.com@evil.com/"):
            self.assertFalse(seo.facebook_link({"facebook":bad}))

    def test_meta_settings(self):
        site=self.data["site"]
        site.update(metaDomainVerification="demoToken123",metaPixelId="123456789")
        pages=seo.build(self.data,self.translations)
        self.assertIn('facebook-domain-verification" content="demoToken123"',pages["index.html"])
        self.assertNotIn("meta-consent.js",pages["zh/index.html"])
        site.update(privacyUrl="https://example.org/privacy")
        pages=seo.build(self.data,self.translations)
        self.assertIn("meta-consent.js",pages["en/index.html"])
        self.assertNotIn("meta-consent.js",pages["index.html"])
        for bad in ({"metaDomainVerification":"<script>"},{"metaPixelId":"abc"},{"privacyUrl":"http://example.com"}):
            with self.assertRaises(ValueError): seo.meta_options(bad)

if __name__=='__main__': unittest.main()
