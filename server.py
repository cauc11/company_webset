"""Local editing service. Python 3.9+, standard library only."""
import json, os, secrets, threading, webbrowser, zipfile, io
import re
from http.client import HTTPConnection, HTTPException
import seo
import guides
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlparse, parse_qs

ROOT = Path(__file__).resolve().parent
TOKEN = secrets.token_urlsafe(32)
LOCK = threading.Lock()

def atomic(path, content):
    temp = path.with_suffix(path.suffix + '.tmp')
    temp.write_bytes(content.encode('utf-8'))
    os.replace(temp, path)

def validate(data, publishing=False):
    if not isinstance(data, dict): raise ValueError('备份必须是网站内容对象')
    if data.get('version') != 1 or not isinstance(data.get('site'), dict):
        raise ValueError('无效的网站数据')
    if not isinstance(data['site'].get('publicUrl',''),str): raise ValueError('正式网站地址必须是文字')
    seo.base_url(data['site'])
    if not all(isinstance(data['site'].get(k,''),str) for k in ('metaDomainVerification','metaPixelId','privacyUrl')):
        raise ValueError('Meta 配置请使用文本')
    seo.meta_options(data['site'])
    home_meta = data['site'].get('homeSeo', {})
    if not isinstance(home_meta, dict) or any(
        not isinstance(entry, dict) or any(not isinstance(entry.get(k, ''), str)
                                           for k in ('title', 'description', 'brandLine'))
        for entry in home_meta.values()
    ):
        raise ValueError('首页搜索标题、描述和品牌行必须为文字')
    def translation(value):
        if not isinstance(value,dict) or any(not isinstance(value.get(l),str) for l in ('zh','en','ru')): raise ValueError('三语字段必须包含中文、英文和俄文')
    if not isinstance(data['site'].get('brand'),str): translation(data['site'].get('brand'))
    for key in ('email','phone','heroImage'):
        if not isinstance(data['site'].get(key),str): raise ValueError('企业信息字段缺失: '+key)
    for key, label, pattern in (
        ('phones', '联系电话', r'\+?[0-9]{3,15}'),
        ('emails', '联系邮箱', r'[^\s@]+@[^\s@]+\.[^\s@]+'),
    ):
        if key not in data['site']: continue
        values=data['site'][key]
        if not isinstance(values,list) or any(not isinstance(value,str) for value in values):
            raise ValueError(label+'必须是文字列表')
        checked=[seo.dial_number(value.strip()) if key=='phones' else value.strip().lower() for value in values]
        if any(not re.fullmatch(pattern,value) for value in checked):
            raise ValueError(label+'格式不正确')
        if len(set(checked))!=len(checked):
            raise ValueError(label+'不能重复')
    for key in ('heroTitle','heroText','about'): translation(data['site'].get(key))
    for key in ('linkedin','telegram','facebook','instagram','youtube'):
        value=data['site'].get(key,'')
        if not isinstance(value,str): raise ValueError('联系方式必须为文字')
        if value:
            url=urlparse(value)
            if url.scheme!='https' or not url.hostname or url.username or url.password or re.search(r'\s',value): raise ValueError(key+' 请填写有效 HTTPS 链接')
    if data['site'].get('facebook') and not seo.facebook_profile(data['site']):
        raise ValueError('请填写 https://www.facebook.com/ 开头的企业主页链接')
    if 'whatsappLabel' in data['site']: translation(data['site']['whatsappLabel'])
    wa=data['site'].get('whatsapp','')
    if not isinstance(wa,str): raise ValueError('WhatsApp 号码无效')
    if wa and (not re.fullmatch(r'\+?[1-9][0-9 ()-]{5,24}',wa) or not re.fullmatch(r'[1-9]\d{6,14}',re.sub(r'[ ()+-]','',wa))): raise ValueError('WhatsApp 请填写带国家代码的电话号码')
    for key in ('categories', 'products', 'sections'):
        if not isinstance(data.get(key), list): raise ValueError('缺少列表: '+key)
        if any(not isinstance(item,dict) or not isinstance(item.get('id'),str) for item in data[key]): raise ValueError('项目编号无效')
        ids = [item['id'] for item in data[key]]
        if len(ids) != len(set(ids)): raise ValueError('编号不能重复: '+key)
    for c in data['categories']:
        translation(c.get('title'));translation(c.get('description'))
        if not isinstance(c.get('image'),str): raise ValueError('分类图片字段缺失')
    categories = {c['id'] for c in data['categories']}
    for p in data['products']:
        if p['category'] not in categories: raise ValueError('产品分类不存在')
        translation(p.get('name'))
        if 'description' in p: translation(p['description'])
        if not isinstance(p.get('image'),str): raise ValueError('产品图片字段缺失')
        if not isinstance(p['specs'], dict): raise ValueError('规格格式错误')
        for key,spec in p['specs'].items():
            if not key or '.' in key or key in ('__proto__','constructor','prototype'): raise ValueError('规格字段名称无效')
            if not isinstance(spec,dict): raise ValueError('规格格式错误')
            if 'value' in spec: translation(spec.get('label'));translation(spec['value'])
            else: translation(spec)
    for s in data['sections']:
        translation(s.get('title'));translation(s.get('description'))
        if not isinstance(s.get('visible'),bool): raise ValueError('模块显示设置无效')
        if s['type'] not in ('categories','applications','quality'): raise ValueError('模块类型错误')
        if s['columns'] not in (1,2,3,4) or s['ratio'] not in ('4/3','1/1','16/9'): raise ValueError('布局参数错误')
        if not isinstance(s['items'], list): raise ValueError('模块内容错误')
        for item in s['items']:
            if not isinstance(item,dict): raise ValueError('图文项目无效')
            translation(item.get('title'));translation(item.get('description'))
            if not isinstance(item.get('image'),str) or not isinstance(item.get('productIds'),list): raise ValueError('图文项目字段缺失')
            if any(product_id not in {p['id'] for p in data['products']} for product_id in item['productIds']): raise ValueError('关联产品不存在')
    guides.validate(data, publishing)
    def walk(value):
        if isinstance(value, dict):
            for k,v in value.items():
                if k in ('image','heroImage') and v:
                    if not isinstance(v,str) or not v.startswith('images/') or '..' in v or '\\' in v or any(c in v for c in '<>"\''): raise ValueError('图片路径无效')
                walk(v)
        elif isinstance(value,list):
            for v in value: walk(v)
    walk(data)
    variants_by_image=data.get('imageVariants',{})
    if not isinstance(variants_by_image,dict): raise ValueError('响应式图片配置无效')
    def responsive_path(value):
        return isinstance(value,str) and re.fullmatch(r'images/(?:[a-zA-Z0-9_-]+/)*[a-zA-Z0-9_-]+\.webp',value)
    for source,variants in variants_by_image.items():
        if not responsive_path(source) or not isinstance(variants,dict) or source not in variants.values():
            raise ValueError('响应式图片配置无效')
        if any(not re.fullmatch(r'[1-9][0-9]{0,3}',width) or not responsive_path(path)
               for width,path in variants.items()):
            raise ValueError('响应式图片路径或宽度无效')

class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw): super().__init__(*a,directory=str(ROOT),**kw)
    def end_headers(self):
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        super().end_headers()
    def reply(self, data, code=200):
        body=json.dumps(data,ensure_ascii=False).encode()
        self.send_response(code);self.send_header('Content-Type','application/json; charset=utf-8');self.end_headers();self.wfile.write(body)
    def do_GET(self):
        path=urlparse(self.path).path
        # Drafts and publication share the renderer, including localized product selection.
        if parse_qs(urlparse(self.path).query).get('preview')==['1'] and re.fullmatch(r'/(?:zh|en|ru)/(?:guides/)?[^/]+\.html|/js/catalog-(?:zh|en|ru)\.js',path):
            with LOCK:
                draft=json.loads((ROOT/'data/draft.json').read_text(encoding='utf-8'))
                translations=json.loads((ROOT/'data/translations.json').read_text(encoding='utf-8'))
                result=seo.build(draft,translations,preview=True).get(path[1:])
            if result is None: return self.send_error(404)
            mime='application/javascript' if path.endswith('.js') else 'text/html'
            if mime=='text/html':
                result=re.sub(r'(js/catalog-(?:zh|en|ru)\.js)"',r'\1?preview=1"',result)
                result=result.replace('<body>','<body><div class="preview-banner">草稿预览 · 尚未发布</div>')
            body=result.encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type',mime+'; charset=utf-8')
            self.send_header('Content-Length',str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if path=='/api/session':
            with LOCK:
                draft=json.loads((ROOT/'data/draft.json').read_text(encoding='utf-8'))
                published=json.loads((ROOT/'data/published.json').read_text(encoding='utf-8'))
            return self.reply({'token':TOKEN,'unpublished':draft!=published})
        if path=='/api/draft': return self.reply(json.loads((ROOT/'data/draft.json').read_text(encoding='utf-8')))
        if path=='/api/export':
            buffer=io.BytesIO()
            with LOCK, zipfile.ZipFile(buffer,'w',zipfile.ZIP_DEFLATED) as z:
                published=json.loads((ROOT/'data/published.json').read_text(encoding='utf-8'))
                generated=seo.publish(ROOT,published)
                public=guides.public_data(published)
                image_paths={seo.BRAND_LOGO,published['site'].get('heroImage','')}
                image_paths.update(p.get('image','') for p in published['products'])
                image_paths.update(c.get('image','') for c in published['categories'])
                image_paths.update(item.get('image','') for section in published['sections'] if section['visible'] for item in section['items'])
                for guide in public.get('guides',[]):
                    image_paths.add(guide.get('image',''))
                    image_paths.update(block.get('image','') for block in guide['blocks'])
                image_paths.update(seo.share_image(src) for src in tuple(image_paths) if src)
                variants=published.get('imageVariants',{})
                for source in tuple(image_paths):
                    image_paths.update(variants.get(source,{}).values())
                for name in sorted(image_paths-{''}):
                    asset=(ROOT/name).resolve()
                    if asset.is_relative_to((ROOT/'images').resolve()) and asset.is_file(): z.write(asset,name)
                for folder in ('css','js','products'):
                    for p in (ROOT/folder).rglob('*'):
                        if p.is_file() and p.name not in ('admin.js','admin.css','image-upload.js') and p.relative_to(ROOT).as_posix() not in generated: z.write(p,p.relative_to(ROOT))
                for name in generated: z.write(ROOT/name,name)
                if seo.meta_options(published['site'])[1] and published['site'].get('publicUrl'):
                    headers=(ROOT/'_headers').read_text(encoding='utf-8')
                    z.writestr('_headers',headers.replace("script-src 'self'", "script-src 'self' https://connect.facebook.net"))
                else:
                    z.write(ROOT/'_headers','_headers')
                if public==published:
                    z.write(ROOT/'data/published.json','content-backup.json')
                else:
                    z.writestr('content-backup.json',json.dumps(public,ensure_ascii=False,indent=2))
            self.send_response(200);self.send_header('Content-Type','application/zip');self.send_header('Content-Disposition','attachment; filename="wire-portal.zip"');self.end_headers();self.wfile.write(buffer.getvalue());return
        if path.startswith('/data/') or path.endswith(('.py','.cjs','.cmd')): return self.send_error(403)
        return super().do_GET()
    def do_POST(self):
        if self.headers.get('X-Editor-Token') != TOKEN: return self.reply({'error':'请刷新管理页面后重试'},403)
        origin=self.headers.get('Origin')
        if origin and origin != 'http://'+self.headers.get('Host',''): return self.reply({'error':'来源不允许'},403)
        try:
            length=int(self.headers.get('Content-Length','0'))
            if length>30*1024*1024: raise ValueError('文件过大，上限 30MB')
            raw=self.rfile.read(length)
            path=urlparse(self.path).path
            with LOCK:
                if path=='/api/upload':
                    ext='.jpg' if raw.startswith(b'\xff\xd8\xff') else '.png' if raw.startswith(b'\x89PNG\r\n\x1a\n') else '.webp' if raw[:4]==b'RIFF' and raw[8:12]==b'WEBP' else None
                    if not ext: raise ValueError('仅支持 JPG、PNG、WebP 图片')
                    relative='images/uploads/'+secrets.token_hex(12)+ext
                    (ROOT/'images/uploads').mkdir(exist_ok=True)
                    (ROOT/relative).write_bytes(raw)
                    return self.reply({'path':relative})
                data=json.loads(raw);validate(data,publishing=path=='/api/publish')
                payload=json.dumps(data,ensure_ascii=False,indent=2)
                if path=='/api/save': atomic(ROOT/'data/draft.json',payload)
                elif path=='/api/publish':
                    seo.publish(ROOT,data)
                    atomic(ROOT/'data/draft.json',payload)
                    atomic(ROOT/'data/published.json',payload)
                else: return self.reply({'error':'接口不存在'},404)
            self.reply({'ok':True})
        except (ValueError,KeyError,TypeError) as e: self.reply({'error':str(e)},400)
        except OSError: self.reply({'error':'写入失败，请检查磁盘空间与目录权限'},500)

def editor_running(port):
    # On Windows two Python HTTP servers can otherwise share a listening port.
    conn = HTTPConnection('127.0.0.1', port, timeout=2)
    try:
        conn.request('GET', '/admin.html')
        response = conn.getresponse()
        page = (ROOT/'admin.html').read_bytes()
        return response.status == 200 and response.read(len(page)+1) == page
    except (OSError, HTTPException):
        return False
    finally:
        conn.close()

if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser();parser.add_argument('--no-browser',action='store_true');parser.add_argument('--port',type=int,default=8765);args=parser.parse_args()
    url=f'http://127.0.0.1:{args.port}/admin.html'
    if editor_running(args.port):
        print('Editor already running:',url,flush=True)
        if not args.no_browser: webbrowser.open(url)
        raise SystemExit(0)
    server=ThreadingHTTPServer(('127.0.0.1',args.port),Handler)
    seo.publish(ROOT,json.loads((ROOT/'data/published.json').read_text(encoding='utf-8')))
    print('Editor: '+url,flush=True)
    if not args.no_browser: threading.Timer(0.7,lambda:webbrowser.open(url)).start()
    server.serve_forever()
