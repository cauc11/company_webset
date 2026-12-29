"""Regression checks for the localized buying and export flow (no network)."""
import json
import re
import unittest
import posixpath
from pathlib import Path
from urllib.parse import urlsplit, unquote
from html.parser import HTMLParser

import seo
import server

ROOT=Path(__file__).resolve().parent

class Assets(HTMLParser):
    def __init__(self, body):
        super().__init__()
        self.targets=[]
        self.images=[]
        self.feed(body)

    def handle_starttag(self, tag, attrs):
        attrs=dict(attrs)
        for field in ('src','href'):
            if attrs.get(field):
                self.targets.append(attrs[field])
        if tag=='img':
            self.images.append(attrs['src'])
            self.targets.extend(src.split()[0] for src in attrs.get('srcset','').split(',') if src)

def invalid_links(files, names):
    problems=[]
    for name,body in files.items():
        if not name.endswith('.html'):continue
        for url in Assets(body).targets:
            ref=urlsplit(url)
            if ref.scheme or ref.netloc: continue
            relative=posixpath.normpath(posixpath.join(posixpath.dirname(name),unquote(ref.path))) if ref.path else name
            if relative not in names:
                problems.append((name,url))
            elif ref.fragment and relative in files and 'id="'+ref.fragment+'"' not in files[relative]:
                problems.append((name,url))
    return problems

class BuyerTests(unittest.TestCase):
    def setUp(self):
        self.data=json.loads((ROOT/'data/published.json').read_text(encoding='utf-8'))
        server.validate(self.data)
        self.translations=json.loads((ROOT/'data/translations.json').read_text(encoding='utf-8'))

    def test_localized_purchase(self):
        files=seo.build(self.data,self.translations)
        for lang in seo.LANGS:
            index=json.loads(files[f'js/catalog-{lang}.js'].split(' = ',1)[1].strip().rstrip(';'))
            self.assertEqual([i['id'] for i in index],[p['id'] for p in self.data['products']])
            catalog=files[f'{lang}/catalog.html']
            self.assertEqual(len(index),catalog.count('data-pick='))
            self.assertEqual(len(index),catalog.count('class="card-image-link"'))
            home=files[f'{lang}/index.html']
            self.assertNotIn('id="order-cases"',home)
            self.assertIn('intent=visit',home)
            self.assertIn('intent=trade',home)
            contact=files[f'{lang}/contact.html']
            self.assertIn('class="contact-directory"', contact)
            self.assertIn('class="enquiry-context"',contact)
            self.assertIn('js/enquiry.js',contact)
            self.assertLess(catalog.index('js/enquiry.js'),catalog.index('js/buyer.js'))
            self.assertNotIn('js/buyer.js',contact)
            self.assertNotRegex(contact.split('<main')[1].split('class="social-profiles"')[0].split('</main>')[0],r'<(?:form|input|textarea|select|a)\b')
            for item in index:
                html=files[lang+'/'+item['url']]
                self.assertIn('data-pdf',html)
                self.assertIn('intent=sample',html)
                self.assertNotIn('wa.me/',html)
                self.assertIn('data-contact-copy',html)
                self.assertIn('js/buyer.js',html)
                self.assertLess(html.index('js/enquiry.js'),html.index('js/buyer.js'))
        assets={p.relative_to(ROOT).as_posix() for folder in ['images','css','js'] for p in (ROOT/folder).rglob('*')}
        self.assertEqual(invalid_links(files,set(files)|assets),[])

    def test_contact_values_do_not_navigate(self):
        site=self.data['site']
        site.update(facebook='',phones=['+86 139 0000 0011', '+86 155 0000 0022'], emails=['test@example.org','export@example.org'],
                    whatsapp='+8615500000022',telegram='https://t.me/example',
                    linkedin='https://linkedin.com/company/example')
        files=seo.build(self.data,self.translations)
        for name in ('contact.html','zh/contact.html','en/contact.html','ru/contact.html'):
            html=files[name]
            main=html.split('<main')[1].split('</main>')[0]
            self.assertNotRegex(main,r'<(?:a|form|textarea|input|select)\b|mailto:|wa\.me/|tel:')
            self.assertEqual(main.count('data-contact-copy'),6)
            groups=re.findall(r'<dl class="contact-group">(.*?)</dl>',main,re.S)
            self.assertEqual([re.findall(r'<bdi[^>]*>(.*?)</bdi>',group) for group in groups],[
                ['+8615500000022','+86 139 0000 0011'],
                ['test@example.org','export@example.org'],
                ['https://t.me/example','https://linkedin.com/company/example'],
            ])
            self.assertEqual(main.count('>+8615500000022</bdi>'),1)
            self.assertIn('>https://t.me/example</bdi>',main)
            self.assertIn('>https://linkedin.com/company/example</bdi>',main)
            self.assertIn('format-detection',html)
            self.assertIn('js/contact-actions.js',html)
        site.update(phones=[],emails=[],linkedin='',telegram='')
        html=seo.build(self.data,self.translations)['en/contact.html']
        self.assertIn('>+8615500000022</bdi>',html)
        self.assertEqual(html.count('data-contact-copy'),1)
        self.assertEqual(html.count('class="contact-group"'),1)
        site.update(whatsapp='',emails=['orders@example.org'])
        mail=seo.contact_groups(site,'en')
        self.assertEqual(mail.count('class="contact-group"'),1)
        self.assertIn('>orders@example.org</bdi>',mail)
        site.update(emails=[])
        self.assertEqual(seo.contact_groups(site,'en'),'')

    def test_contact_whatsapp_label(self):
        site=self.data['site']
        site.update(whatsapp='+8613800000000',phones=['+86 138 0000 0000'],emails=[])
        site.pop('whatsappLabel',None)
        server.validate(self.data)
        self.assertIn('WhatsApp / 电话</dt>', seo.contact_groups(site,'zh'))
        site['whatsappLabel']={'zh':'  销售 <华北> & 出口  ','en':'Sales team','ru':'  '}
        server.validate(self.data)
        files=seo.build(self.data,self.translations)
        for lang, label in [('zh','销售 &lt;华北&gt; &amp; 出口'), ('en','Sales team'), ('ru','WhatsApp / Телефон')]:
            page=files[f'{lang}/contact.html']
            self.assertIn(label+'</dt>', page)
            self.assertIn(' · '+label+' · +8613800000000"', page)
            self.assertEqual(page.count('>+8613800000000</bdi>'),1)
            self.assertNotIn(label+'</dt>', files[f'{lang}/index.html'])
        self.assertNotIn('<华北>',files['zh/contact.html'])
        site['phones']=[]
        self.assertIn('WhatsApp</dt>', seo.contact_groups(site,'ru'))
        self.assertIn('Sales team</dt>', seo.contact_groups(site,'en'))
        site['whatsapp']=''
        self.assertNotIn('Sales team', seo.contact_groups(site,'en'))
        site['whatsappLabel']['zh']=[]
        with self.assertRaises(ValueError):
            server.validate(self.data)

    def test_hidden_modules_and_channels(self):
        self.data['site'].update(whatsapp='',emails=[],phones=[])
        for s in self.data['sections']:s['visible']=False
        files=seo.build(self.data,self.translations)
        for lang in seo.LANGS:
            home=files[f'{lang}/index.html']
            self.assertNotIn('feature-bar',home)
            self.assertNotIn('#factory',home)
            self.assertNotIn('#find-by-need',home)
            for path in (f'{lang}/contact.html',f'{lang}/'+seo.filename('product','GW-001')):
                self.assertNotIn('wa.me',files[path])
                self.assertNotIn('mailto:',files[path])

    def test_series_and_image_target(self):
        files=seo.build(self.data,self.translations)
        for lang in seo.LANGS:
            home=files[f'{lang}/index.html']
            for ref, img in re.findall(r'class="card-image-link" href="([^"]+)"><img src="([^"]+)"',home):
                match=re.search(r'/((?:GW|CF|FT|MX)-\d+)-\d+\.webp$',img)
                if match:self.assertEqual(ref,seo.filename('product',match.group(1)))

if __name__=='__main__':unittest.main()
