"""Integration test in an isolated copy; never changes real site content."""
import copy, io, json, shutil, subprocess, sys, tempfile, time, urllib.request, urllib.error, zipfile
from pathlib import Path
root=Path(__file__).resolve().parent
with tempfile.TemporaryDirectory() as tmp:
    site=Path(tmp)/'site';shutil.copytree(root,site,ignore=shutil.ignore_patterns('__pycache__'))
    proc=subprocess.Popen([sys.executable,str(site/'server.py'),'--no-browser','--port','18766'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    base='http://127.0.0.1:18766'
    def get(path): return urllib.request.urlopen(base+path).read()
    def post(path,data,token,raw=False):
        req=urllib.request.Request(base+path,data=data if raw else json.dumps(data).encode(),headers={'X-Editor-Token':token,'Content-Type':'application/octet-stream' if raw else 'application/json'})
        return json.loads(urllib.request.urlopen(req).read())
    try:
        for _ in range(30):
            try: token=json.loads(get('/api/session'))['token'];break
            except OSError: time.sleep(.1)
        again=subprocess.run([sys.executable,str(site/'server.py'),'--no-browser','--port','18766'],
                             capture_output=True,timeout=10,check=True)
        assert b'Editor already running' in again.stdout
        assert json.loads(get('/api/session'))['token']==token
        draft=json.loads(get('/api/draft'));published=(site/'js/content.js').read_bytes()
        draft['sections'].reverse();draft['sections'][0]['columns']=2;draft['site']['brand']='Integration Test'
        draft['site']['publicUrl']='https://example.org/company'
        draft['site']['phones']=['+86 138 0000 0000','+86 10 5555 0001']
        draft['site']['emails']=['sales@example.com','orders@example.com']
        draft['site']['whatsapp']='+8613800000000'
        labels={'zh':'外贸销售（WhatsApp 同号）','en':'Export sales','ru':'Отдел продаж'}
        draft['site']['whatsappLabel']=labels
        initial_contacts={lang:(site/lang/'contact.html').read_bytes() for lang in labels}
        post('/api/save',draft,token)
        assert json.loads(get('/api/draft'))==draft
        assert json.loads(get('/api/session'))['unpublished'] is True
        for language, label in labels.items():
            path=f'/{language}/contact.html'
            assert (label+'</dt>').encode() in get(path+'?preview=1')
            assert get(path)==initial_contacts[language]
        assert (site/'js/content.js').read_bytes()==published
        image=(site/'images/galvanized-wire/gw-001.jpg').read_bytes()
        upload=post('/api/upload',image,token,True);assert get('/'+upload['path'])==image
        hidden_section=next(s for s in draft['sections'] if s['items'] and s['type']!='categories')
        hidden_section['visible']=False
        hidden_section['title']['en']='EDITOR_ONLY_SECTION'
        private_upload=post('/api/upload',image,token,True)['path']
        hidden_section['items'][0]['image']=private_upload
        draft['site']['heroImage']=upload['path'];post('/api/publish',draft,token)
        assert json.loads(get('/api/session'))['unpublished'] is False
        assert b'EDITOR_ONLY_SECTION' in get('/api/draft') and b'EDITOR_ONLY_SECTION' not in get('/js/content.js')
        assert b'Integration Test' in get('/js/content.js')
        package=zipfile.ZipFile(io.BytesIO(get('/api/export')))
        assert 'admin.html' not in package.namelist() and 'server.py' not in package.namelist()
        headers=package.read('_headers').decode()
        assert "script-src 'self'; frame-ancestors 'self'" in headers
        assert 'X-Content-Type-Options: nosniff' in headers and 'Referrer-Policy: strict-origin-when-cross-origin' in headers
        assert 'js/enquiry.js' in package.namelist()
        assert private_upload not in package.namelist()
        assert 'css/admin.css' not in package.namelist() and 'js/image-upload.js' not in package.namelist()
        for name in ['js/content.js','content-backup.json']:
            assert b'EDITOR_ONLY_SECTION' not in package.read(name) and private_upload.encode() not in package.read(name)
        assert upload['path'] in package.namelist()
        logo='images/branding/ouke-logo-v1.png'
        assert package.read(logo)==(site/logo).read_bytes()
        for page in ('index.html','zh/index.html','en/index.html','ru/index.html'):
            expected=logo if '/' not in page else '../'+logo
            assert package.read(page).count(f'src="{expected}"'.encode())==2
        import guides
        assert json.loads(package.read('content-backup.json'))==guides.public_data(draft)
        for page in ['index.html','catalog.html','contact.html','products/wire-mesh.html']: assert package.read(page)
        assert b'https://example.org/company/en/index.html' in package.read('sitemap.xml')
        assert b'rel="canonical"' in package.read('en/index.html')
        assert b'Integration Test' in get('/ru/index.html')
        for language in ('zh','en','ru'):
            contact=package.read(f'{language}/contact.html')
            assert (labels[language]+'</dt>').encode() in contact
            assert contact==get(f'/{language}/contact.html')
            assert b'>+8613800000000</bdi>' in contact and b'>+86 10 5555 0001</bdi>' in contact
            assert b'>sales@example.com</bdi>' in contact and b'>orders@example.com</bdi>' in contact
            assert contact.count(b'data-contact-copy')==4
            assert contact.count(b'class="contact-group"')==2
            assert contact.index(b'>+86 10 5555 0001</bdi>') < contact.index(b'</dl>') < contact.index(b'>sales@example.com</bdi>')
            assert not any(part in contact for part in [b'wa.me/',b'mailto:',b'tel:',b'data-inquiry',b'id="composer"'])
            main=contact.split(b'<main')[1].split(b'</main>')[0]
            assert b'<a ' not in main.split(b'class="social-profiles"')[0]
            assert (b'class="facebook-link"' in main)==bool(draft['site'].get('facebook'))
            assert b'target="_blank"' not in contact
        assert 'js/contact-actions.js' in package.namelist()
        # Exercise the guide lifecycle only in this test's temporary directory.
        from test_guides import example
        extra=example(draft['products'][0]['id'])
        block_image=post('/api/upload',image,token,True)
        extra['blocks'][0]['image']=block_image['path']
        isolated=dict(draft,guides=[extra])
        post('/api/save',isolated,token)
        path='/en/guides/fit-check.html'
        assert b'Five measurements en' in get(path+'?preview=1')
        assert b'sharer.php' not in get(path+'?preview=1')
        assert path[1:] not in zipfile.ZipFile(io.BytesIO(get('/api/export'))).namelist()
        post('/api/publish',isolated,token)
        exported=zipfile.ZipFile(io.BytesIO(get('/api/export')))
        assert b'sharer.php' in exported.read(path[1:])
        assert b'guides/index.html' in exported.read('ru/index.html')
        assert 'css/guides.css' in exported.namelist()
        assert exported.read(block_image['path'])==image
        extra['visible']=False
        post('/api/publish',isolated,token)
        hidden=zipfile.ZipFile(io.BytesIO(get('/api/export')))
        assert b'Five measurements en' not in hidden.read('js/content.js')
        assert b'Five measurements en' not in hidden.read('content-backup.json')
        assert path[1:] not in hidden.namelist()
        assert block_image['path'] not in hidden.namelist()
        assert not (site/path[1:]).exists()
        duplicate=copy.deepcopy(draft)
        duplicate['site']['emails']=['sales@example.com','Sales@example.com']
        for invalid in [[],{'version':1},dict(draft,products=draft['products']+[draft['products'][0]]),duplicate]:
            try: post('/api/save',invalid,token);raise AssertionError('Invalid import accepted')
            except urllib.error.HTTPError as e: assert e.code==400
        try: post('/api/save',draft,'bad-token');raise AssertionError('Unauthorized write accepted')
        except urllib.error.HTTPError as e: assert e.code==403
        try: post('/api/upload',b'<svg/>',token,True);raise AssertionError('SVG accepted')
        except urllib.error.HTTPError as e: assert e.code==400
        print('PASS: disk persistence, draft separation, upload, publish, ZIP migration, invalid import and write protection')
    finally: proc.terminate();proc.wait()
