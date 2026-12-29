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
