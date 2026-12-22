"""Guide contract tests with sample content independent of the editor's current articles."""
import copy
import json
from pathlib import Path
import re
import tempfile
import unittest
from xml.etree import ElementTree as ET

import guides
import seo
import server
from test_buyers import invalid_links

ROOT=Path(__file__).resolve().parent


def example(pid):
    def tri(txt):
        return {l:txt+' '+l for l in seo.LANGS}
    return dict(slug='fit-check', visible=True, title=tri('Five measurements'),
        description=tri('A practical checklist'), image='', productIds=[pid],
        blocks=[dict(heading=tri('Fitting'),text=tri('Check the ends'),diagram='spool',
            table=[[tri('Key'),tri('Dimension'),tri('Unit')],[tri('B'),tri('Flange'),tri('mm')]])],
        enquiry=tri('Please check'),sources=[dict(label=tri('Drawing'),url='https://example.org/drawing')])


class GuideTests(unittest.TestCase):
    def setUp(self):
        self.data=json.loads((ROOT/'data/published.json').read_text('utf8'))
        self.data['site']['publicUrl']='https://example.org/demo'
        self.tr=json.loads((ROOT/'data/translations.json').read_text('utf8'))
        self.pid=self.data['products'][0]['id']
        self.a=example(self.pid)
        self.data['guides']=[self.a]

    def test_routes_and_crosslinks(self):
        server.validate(self.data, publishing=True)
        files=seo.build(self.data,self.tr)
        assets={p.relative_to(ROOT).as_posix() for d in ['images','js','css'] for p in (ROOT/d).rglob('*')}
        self.assertEqual(invalid_links(files,set(files)|assets),[])
        locs={x.text for x in ET.fromstring(files['sitemap.xml']).iter() if x.tag.endswith('}loc')}
        for lang in seo.LANGS:
            path=lang+'/guides/fit-check.html'
            url='https://example.org/demo/'+path
            self.assertIn(url,locs)
            self.assertIn('https://example.org/demo/'+lang+'/guides/index.html',locs)
            page=files[path]
            product=seo.filename('product',self.pid)
            self.assertIn('href="../'+product+'"',page)
            self.assertIn('href="guides/fit-check.html"',files[lang+'/'+product])
            self.assertIn('href="guides/index.html"',files[lang+'/index.html'])
            self.assertIn('href="fit-check.html"',files[lang+'/guides/index.html'])
            self.assertIn('rel="canonical" href="'+url+'"',page)
            for l in seo.LANGS:
                self.assertIn('hreflang="'+l+'" href="https://example.org/demo/'+l+'/guides/fit-check.html"',page)
            self.assertIn('property="og:type" content="article"',page)
            self.assertIn('facebook.com/sharer/sharer.php',page)
            self.assertIn('data-contact-copy',page)
            self.assertIn('class="guide-diagram"',page)
            self.assertIn('Flange '+lang,page)
            self.assertIn('class="guide-cell-label" aria-hidden="true">Dimension '+lang+'</span>Flange '+lang,page)
            self.assertIn('class="contact-value">Please check '+lang+'</p>',page)
            article=json.loads(re.search(r'application/ld\+json">(.*?)</script>',page)[1])
            self.assertEqual(article['mainEntityOfPage'],url)
            self.assertEqual(article['headline'],self.a['title'][lang])
        preview=seo.build(self.data,self.tr,preview=True)['en/guides/fit-check.html']
        self.assertNotIn('sharer.php',preview)
        self.assertIn('noindex',preview)
        self.data['site']['publicUrl']=''
        self.assertNotIn('sharer.php',seo.build(self.data,self.tr)['en/guides/fit-check.html'])

    def test_input_and_escape(self):
        self.a['title']['en']='</script><img src=x>'
        src=seo.build(self.data,self.tr)['en/guides/fit-check.html']
        self.assertNotIn('<img src=x>',src)
        self.assertIn('&lt;img src=x&gt;',src)
        for fields in [dict(slug='../../unsafe'),dict(slug='index'),dict(slug='a.html'),
                       dict(slug='con'),dict(productIds=['unknown-id']),dict(image='../x.png'),
                       dict(sources=[dict(label=self.a['title'],url='javascript:alert(1)')])]:
            with self.assertRaises(ValueError):
                server.validate(dict(self.data,guides=[dict(self.a,**fields)]))
        with self.assertRaises(ValueError):
            server.validate(dict(self.data,guides=[self.a,self.a]))
        self.a['blocks'][0]['text']['ru']=''
        server.validate(self.data)
        with self.assertRaises(ValueError): server.validate(self.data,publishing=True)
        self.a['visible']=False
        server.validate(self.data,publishing=True)
        self.assertEqual(guides.public_data(self.data)['guides'],[])

    def test_hide_delete_and_legacy(self):
        legacy=copy.deepcopy(self.data)
        del legacy['guides']
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            (root/'data').mkdir()
            (root/'data/translations.json').write_text(json.dumps(self.tr),'utf8')
            seo.publish(root,self.data)
            self.assertTrue((root/'ru/guides/fit-check.html').exists())
            self.a['visible']=False
            seo.publish(root,self.data)
            self.assertFalse((root/'ru/guides/fit-check.html').exists())
            self.assertFalse((root/'zh/guides/index.html').exists())
            self.assertEqual(seo.build(legacy,self.tr),seo.build(self.data,self.tr))
            server.validate(legacy,publishing=True)

if __name__=='__main__':
    unittest.main()
