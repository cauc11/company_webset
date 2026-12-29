<img src="images/branding/ouke-logo-v1.png" alt="OUKE METAL" width="150">

# 欧刻金属三语企业官网

天津市欧刻金属制品有限公司的产品展示与询价网站。客户可以按用途选型、对比规格、下载产品资料并整理询价单。运营人员在本机用中文后台维护首页、产品、图片和中英俄三语文案。对外发布的是静态文件，托管端无需运行 Python 或数据库。

[中文官网](https://oukemetalworks.com/zh/index.html) · [English](https://oukemetalworks.com/en/index.html) · [Русский](https://oukemetalworks.com/ru/index.html) · [产品中心](https://oukemetalworks.com/zh/catalog.html) · [联系我们](https://oukemetalworks.com/zh/contact.html)

## 按任务找文档

| 你要做什么 | 从这里开始 |
| --- | --- |
| 第一次接手，了解目录、数据和页面之间的关系 | [项目详解](PROJECT.md) |
| 换图、改规格、拖动首页、维护联系方式 | [后台使用说明](使用说明.md) |
| 写三语技术指南、插入尺寸图、关联产品、隐藏文章 | [技术指南编辑步骤](使用说明.md#guides) |
| 核对产品分类、规格口径和图片 | [产品目录与发布前核对清单](reviews/catalog-20261214.md) |
| 保存版本、备份和恢复 Git 历史 | [版本管理说明](版本管理说明.md) |
| 查每批具体改了哪些文件 | [修改记录](修改记录.md)（最新记录在末尾） |
| 检查部署包、运行测试、排查上线问题 | [部署与验收](PROJECT.md#release) · [测试](PROJECT.md#tests) · [故障排查](PROJECT.md#troubleshooting) |

## 在本机打开

已有项目文件夹时直接使用，避免重复克隆后编辑错副本。Windows 需要 **Python 3.9 或以上版本**，在项目根目录双击 **`启动管理.cmd`**，保留服务窗口。浏览器显示「草稿已载入」后即可编辑。

首次从 GitHub 获取时，在准备存放项目的目录执行以下命令。已安装 Git 且有仓库访问权限即可克隆。

```powershell
git clone https://github.com/cauc11/company_webset.git
Set-Location -LiteralPath .\company_webset
python server.py
```

如果电脑只提供 `py`，在项目根目录运行 `py -3 server.py`。仅用后台编辑时不需要安装 Node.js 或执行依赖安装命令。

| 打开位置 | 用途 |
| --- | --- |
| [本机管理后台](http://127.0.0.1:8765/admin.html) | 维护草稿、预览、发布和导出 |
| [本机中文](http://127.0.0.1:8765/zh/index.html) · [英文](http://127.0.0.1:8765/en/index.html) · [俄文](http://127.0.0.1:8765/ru/index.html) | 查看本机最近一次发布的三语页面 |

上述地址仅在本机服务运行时可用。工作完成后先保存，再在服务窗口按 `Ctrl+C` 停止。请勿把管理服务开放到公网。

## 在本地审阅技术指南

打开管理服务后可预览 [中文](http://127.0.0.1:8765/zh/guides/index.html?preview=1) · [English](http://127.0.0.1:8765/en/guides/index.html?preview=1) · [Русский](http://127.0.0.1:8765/ru/guides/index.html?preview=1)。首批五篇草稿覆盖镀锌工艺、丝径与上锌量、线轴尺寸、工厂采购和不锈钢滤芯替换。

从后台点「技术指南」→「当前编辑语言」→「预览指南列表」。预览会保存当前草稿。点文章标题进入正文，切换语言会保留同一篇文章。用 [GW-008 英文指南](http://127.0.0.1:8765/en/guides/wire-spool-dimensions.html?preview=1) 可以核对图示、表格、询价示例和产品页之间的链接。仅审稿时请保留网址中的 `?preview=1`，无需发布或导出。

## 改一款产品并上线

以 [GW-008 轴装镀锌丝](https://oukemetalworks.com/zh/product-gw-008-4a416d526f.html) 为例。

1. 在后台左侧点「备份草稿 JSON」。需要搬迁或恢复图片时，另存整个项目目录。
2. 点「产品管理」，搜索 `GW-008` 并展开。修改介绍、规格或图片。切换「当前编辑语言」分别核对中文、English、Русский。切换语言不会自动翻译。
3. 点「保存草稿」→「预览草稿」。检查图片、规格单位和询价内容。预览会先保存当前草稿。
4. 全部改动确认后，点「发布到本地网站」→「确定」。打开不带 `?preview=1` 的三语页面复核，再点「导出已发布网站 ZIP」。
5. 双击 `版本管理.cmd`，核对全部改动，填写标题和修改点，保存本地 Git 版本。需要同步 GitHub 时再推送。
6. 先检查托管项目有无自动部署。沿用本项目的手动流程时，将刚导出的完整 ZIP 上传至原 Netlify 项目，确认正式版本生效后检查官网。不要重复提交同一版本。

**保存草稿只更新本机草稿。发布到本地会更新所有本机访客页面。GitHub 保存项目历史。客户看到的版本由实际部署决定。**

## 产品与询价

本次文档按 2026 年 12 月 17 日的发布数据整理，四类共 33 款产品，三个语种共用产品编号。

| 分类 | 款数 | 客户选型示例 |
| --- | ---: | --- |
| [镀锌丝与绑扎丝](https://oukemetalworks.com/zh/category-galvanized-wire-3442b66a66.html) | 12 | 按用途、丝径、镀层和交付形式选择 |
| [工业过滤与筛分](https://oukemetalworks.com/zh/category-industrial-filtration-13f6068792.html) | 9 | 按过滤介质、精度、安装尺寸及工况选型 |
| [异形网件与深加工](https://oukemetalworks.com/zh/category-custom-fabrication-6403b2d716.html) | 6 | 提供图纸、样品或带尺寸的照片 |
| [金属丝网与围栏](https://oukemetalworks.com/zh/category-metal-mesh-1268778f28.html) | 6 | 核对网孔、丝径或板厚、幅宽及数量 |

客户点击「加入询价」后，可对比规格并编辑清单。点「查看联系方式」后，先粘贴收件人，再复制清单到邮件或聊天正文并发送。**网站不会自动发出询价。** 浏览器允许暂存时，同一标签页内按语言和选品组合保留正文。点「清空」可一并删除。

## 部署前的两项检查

- **只上传后台导出的静态包。** 仓库含草稿、管理程序、源素材和版本资料。不要把仓库根目录直接用作公开站点。
- 公开包里的 `content-backup.json` 和 `js/content.js` 排除了隐藏的首页模块与指南。完整备份请保留本地项目。旧包和 Git 历史可能仍有原内容，请勿把未获授权的客户资料、成本、密码或访问令牌写进内容字段。

维护时请先阅读[本项目维护约定](AGENTS.md)。日常操作不需要运行初始化或历史迁移脚本。
