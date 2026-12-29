# 档案馆维护

网站入口为 [/My-Website/GEORGE-SAND/](https://tsrat.github.io/My-Website/GEORGE-SAND/)。维护 `sites/george-sand/`，再由 `npm run build:george-sand` 更新发布目录，避免单独修改副本。档案馆卡片由站点配置生成。

阅读顺序和来源见 [CONTENT.md](CONTENT.md)。排版与地图维护见 [DESIGN.md](DESIGN.md) 和 [界面对应表](design/implementation-map.md)。检查命令见 [TECH.md](TECH.md)。

扩大书信覆盖时，逐封核对收信人、日期和公开版次，保留查不到公开全文时的书目。地图更新时查验同一地点的多条记录，特别留意停留、转述和通信地址的区别。

本次接入从主分支 `58914c8` 开始，工作分支为 `codex/george-sand-atlas-20261229`。地图共收录 349 个地点，其中 28 个暂时没有可用的地图标记。对照六卷本目录，可以找到 968 封公开信件的链接。其余书信仍按版本和页码查阅。

地图把 209 种地点记录归入主题，旧链接仍可按原来的具体情形查询。`tests/george-sand.test.mjs` 覆盖主题、地点说明、书信出处和各类阅读页面。与 `tests/site-maintenance-structure.test.mjs` 一起运行，并按 [技术说明](TECH.md) 复查发布目录。跨浏览器检查时，请同时试用窄屏和放大文字后的地图。

本次提交包含站点源码、公开目录、档案馆入口样式、站点登记、维护说明及测试。提交前在独立工作区运行 `npm run build:george-sand`、`npm run validate:sites`、`npm run build:pages` 和 `npm run validate:pages`。15 个入口通过校验，166 份页面和样式中的 1,587 个本地引用均可解析。上述两份测试共 8 项通过。桌面和窄屏浏览器已检查档案馆入口、马德里、前进后退和书信链接。后续可用 Antigravity 复查不同浏览器的键盘操作和缩放。

本次发布不包含构建时在 `docs/` 生成的本地变动。线上结果可在合并后的 Pages 运行记录和正式网址核对。

## 作品目录更新

本次以 `bf7e5c3` 为基础，保留原导读和站点地址。作品页增加目录、分篇检索和关联的年表记录。更新范围为本站源码、对应发布目录及 `tests/george-sand.test.mjs`。网站只包含可公开的书目信息和阅读链接。

复查时，搜索无重音的 `Lelia`，比较《弃儿弗朗索瓦》的小说与戏剧，按篇名找到《粉红色的云》，再试一次从详情返回筛选过的列表。建议 Antigravity 补查不同浏览器的键盘操作、长法文题名换行和放大文字后的分页与返回路径。

## 简介、专题导读和出处

本轮从主分支 `c5408e7` 开始，工作分支为 `codex/george-sand-readings-20261229`。目标是让读者点开任一条目就能了解作品内容，再按原题、选段和出处回到原文。

148 条书目和 141 个合集篇目都有独立简介。六个专题共有 36 篇导读，保留旧地址。参考文献按所引版本标出原题。人物关系改用完整的句子，日期另有说明。苏菲受洗时的父母合在一处显示。有关旺坦和孩子的记载仍保留不确定性。《我的妹妹让娜》保留原来的搜索别名。

提交范围为本站 `assets/` 下的作品、人物、年表、阅读器、地图、资料和样式文件，对应的 `GEORGE-SAND/` 发布文件，四份站内说明和 `tests/george-sand.test.mjs`。工作区中的其他改动不纳入本次发布。构建方式、站点路径和部署配置保持原样。

提交前运行 `npm run build:george-sand`、`npm run validate:sites`，再用 `node --test tests/george-sand.test.mjs tests/site-maintenance-structure.test.mjs` 检查站点与入口。构建和校验成功，16 项测试通过。浏览器检查包括从情节找篇目、打开原文链接所在的段落、返回筛选结果，以及用键盘打开苏菲的两条旧链接。8,922 条出处均可读到所引原题。部分馆藏和旧报刊只提供目录，外部全文的可用性仍受各站限制。

合并前检查固定版本预览，合并后核对 Pages 构建与线上文件。建议 Antigravity 在不同浏览器复查放大文字时的长标题、关系叙述的阅读顺序和键盘焦点。

## 2026 年 12 月 30 日排版与阅读顺序

本轮从主分支 `6b50b8a` 开始，使用 `codex/george-sand-type-20261230`。读者应能在手机和电脑上辨认中文题名、外文原题、年代与人物身份，放大字号后仍能选中长选项并回到原先的结果。页题和书名用宋体，说明和操作用系统无衬线体。中法文沿用字体自带的字距。姓名保留中点，日期保留约数、异说和存疑说明。作品搜索会指出篇目收在哪部书里。人物页分开显示交往记载与人物入口，区分父子两位莫里斯。

提交范围为本站的 `index.html`、`assets/` 下的 `reader.css`、`pages.css`、`works.css`、`core.js`、`reader.js`、`history.js`、`life.js`、`atlas.js`、`works.js`，由构建更新的 `GEORGE-SAND/` 对应文件，本站 `DESIGN.md` 和本说明，以及 `tests/george-sand.test.mjs`。保留原有地址、公开资料、原题、引文和书信的检索键。其他站点及工作区中原有的未提交修改不在本轮范围内。

提交前运行 `npm run build:george-sand`、`npm run validate:sites`、`npm run build:pages` 和 `npm run validate:pages`。15 条站点记录和 1,590 个资源引用校验通过。发布目录与 Pages 产物一致。`node --test tests/george-sand.test.mjs tests/site-maintenance-structure.test.mjs` 的 19 项测试通过。重点回归包括从情节查找收录作品、打开苏菲受洗记录和父亲的生平、核对书信列表与详情的存疑日期、用键盘打开书信来源菜单，以及在 320 像素宽度放大字号。

Antigravity 复看了部分公开页面截图。已根据反馈核对同名人物和日期，长人名允许在窄屏分行。尚未在实体手机上确认所有系统字体和原生菜单。合并前打开本轮提交的独立预览，合并后核对 Pages 的发布记录和线上文件。今后更换字体时，优先复看窄屏上的法文标点、人名中点、标题换行和筛选框焦点。
