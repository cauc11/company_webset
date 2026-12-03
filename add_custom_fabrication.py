"""Add the requested six custom-fabrication entries without resetting other content."""
import json
import zipfile
from datetime import datetime
from pathlib import Path
import seo
from server import validate
from build_metal_portal import t, product

ROOT=Path(__file__).resolve().parent
CATEGORY='custom_fabrication'
def update(data):
    if any(c['id']==CATEGORY for c in data['categories']):
        raise ValueError('Custom fabrication already exists; edit it in the manager instead.')
    data['categories'].append(dict(id=CATEGORY,title=t('异形与深加工定制','Custom mesh fabrication','Изделия из сетки на заказ'),description=t('围绕图纸、样品与使用工况，沟通过滤网片、帽杯、锥篮、滤筒、筛分组件与除沫器的定制供货。','Discuss custom filter discs, caps, baskets, cylinders, screen components and demisters against drawings, samples and operating conditions.','Подбор и поставка фильтрующих дисков, колпачков, корзин, цилиндров, сит и каплеуловителей по чертежам, образцам и условиям работы.'),image='images/generated/filtration-family.png'))
    rows=[
      ('CF-001',('异形切片与包边过滤网','Shaped filter discs & rimmed screens','Фигурные фильтрующие диски и сетки с ободком'),('圆形、环形、腰形等异形网片，以及包边与多层组合网组，按图纸沟通加工要求。','Round, annular, oblong and other shaped screens, with rimmed or multilayer assemblies specified by drawing.','Круглые, кольцевые, овальные и другие сетки, с ободком или многослойной сборкой по чертежу.'),('外形图纸、尺寸公差、材质、网孔、层次与包边要求','Outline drawing, dimensional tolerances, material, aperture, layers and rim details','Чертёж контура, допуски, материал, ячейка, слои и исполнение ободка'),('工艺过滤、设备入口过滤与配套网组','Process filtration, equipment inlet screens and filter packs','Технологическая фильтрация, входные сетки и фильтропакеты')),
      ('CF-002',('过滤帽与过滤杯','Filter caps & cups','Фильтрующие колпачки и чашки'),('帽形、杯形及带法兰的金属过滤件，按安装空间与接口要求选型。','Cap-shaped, cup-shaped and flanged metal filter parts selected for the installation space and connection.','Металлические колпачки, чашки и фланцевые элементы по монтажным размерам и соединениям.'),('材质、成形深度、口径、法兰、网孔及连接方式','Material, forming depth, diameter, flange, aperture and joining method','Материал, глубина, диаметр, фланец, ячейка и способ соединения'),('阀门、喷嘴及小型设备过滤','Valve, nozzle and small-equipment filtration','Фильтрация в клапанах, форсунках и малом оборудовании')),
      ('CF-003',('锥形过滤网与滤篮','Conical strainers & filter baskets','Конические фильтры и фильтрующие корзины'),('锥形网件、提篮式滤篮与带法兰篮体，按流向、压差及支撑要求确认结构。','Conical screens, removable baskets and flanged baskets with construction confirmed for flow direction, pressure drop and support.','Конические сетки, съёмные и фланцевые корзины с учётом потока, перепада давления и опоры.'),('图纸、锥角、尺寸、支撑骨架、流量、压差与安装方式','Drawing, cone angle, dimensions, support structure, flow, pressure drop and installation','Чертёж, угол конуса, размеры, опора, расход, перепад давления и монтаж'),('管道、泵前及设备配套过滤','Pipeline, pump-inlet and equipment filtration','Фильтрация в трубопроводах, перед насосами и в оборудовании')),
      ('CF-004',('过滤筒与定制滤芯','Filter cylinders & custom elements','Фильтрующие цилиндры и элементы на заказ'),('焊接滤筒、折波滤芯及定制端盖组件，围绕滤材、接口与清洗条件确认方案。','Welded cylinders, pleated elements and custom end-cap assemblies specified by media, connections and cleaning conditions.','Сварные цилиндры, гофрированные элементы и торцевые детали по материалу, соединениям и очистке.'),('滤材、过滤要求、长度、接口、端盖、温度与清洗方式','Media, filtration requirement, length, connection, end caps, temperature and cleaning','Материал, требования фильтрации, длина, соединения, торцы, температура и очистка'),('石油化工、循环介质及设备配套过滤','Petrochemical, circulating-fluid and equipment filtration','Фильтрация в нефтехимии, циркуляционных системах и оборудовании')),
      ('CF-005',('楔形丝筛分组件','Custom wedge-wire assemblies','Щелевые узлы из клиновидной проволоки'),('弧形筛、筛板、筛管、筛篮及滤水帽，按缝隙、流向与设备尺寸沟通。','Sieve bends, panels, tubes, baskets and screen nozzles specified by slot, flow direction and equipment dimensions.','Дуговые сита, панели, трубы, корзины и фильтрующие колпачки по щели, потоку и размерам оборудования.'),('缝隙、材质、曲率或外形、流向、支撑与安装接口','Slot, material, curvature or shape, flow direction, support and connections','Щель, материал, кривизна или форма, направление потока, опора и соединения'),('固液分离、排水与工业筛分设备','Solid-liquid separation, drainage and industrial screening','Разделение твёрдой и жидкой фаз, дренаж и промышленные сита')),
      ('CF-006',('丝网除沫器','Wire mesh demisters','Сетчатые каплеуловители'),('丝网除沫垫、分块网垫与环形组件，按塔器或分离设备工况沟通选型。','Mesh demister pads, segmented pads and annular assemblies selected for tower or separator operating conditions.','Сетчатые, секционные и кольцевые каплеуловители под условия колонн и сепараторов.'),('介质、温度、气体流量、尺寸、网垫结构与支撑方式','Medium, temperature, gas flow, dimensions, pad construction and support','Среда, температура, расход газа, размеры, структура и опора'),('石油化工塔器及气液分离设备','Petrochemical towers and gas-liquid separation equipment','Нефтехимические колонны и газожидкостные сепараторы')),
    ]
    for code,name,desc,selection,application in rows:
        data['products'].append(product(code,CATEGORY,name,desc,selection,application))
    for section in data['sections']:
        if section['type']=='categories':
            if section['title'].get('zh')=='三条产品主线':
                section['title']=t('产品与定制服务','Products & custom fabrication','Продукция и изготовление на заказ')
                section['description']=t('自有镀锌丝生产为核心，配套工业过滤、金属丝网与异形深加工定制。','Our own galvanized wire production, complemented by filtration, metal mesh and custom fabrication.','Собственное производство оцинкованной проволоки, фильтрация, металлические сетки и изделия на заказ.')
            section['columns']=2
    validate(data)
    return data

if __name__=='__main__':
    versions={name:update(json.loads((ROOT/f'data/{name}.json').read_text(encoding='utf-8'))) for name in ('draft','published')}
    backup=ROOT.parents[1]/'backups';backup.mkdir(exist_ok=True)
    archive=backup/('wire-portal-before-custom-fabrication-'+datetime.now().strftime('%Y%m%d-%H%M%S')+'.zip')
    with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED) as z:
        for p in ROOT.rglob('*'):
            if p.is_file():z.write(p,Path('wire-portal')/p.relative_to(ROOT))
    with zipfile.ZipFile(archive) as z:assert z.testzip() is None
    for name,data in versions.items():(ROOT/f'data/{name}.json').write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf-8')
    (ROOT/'js/content.js').write_text('window.SITE_DATA = '+json.dumps(versions['published'],ensure_ascii=False)+';',encoding='utf-8')
    seo.publish(ROOT,versions['published'])
    print('Backup:',archive)
    print('Added 1 category and 6 products to draft and published independently.')
