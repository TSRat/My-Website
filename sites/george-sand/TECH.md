# 运行与维护

`index.html` 和 `assets/` 是完整的静态站。按 `site.config.json` 构建到 `GEORGE-SAND/`，由档案馆构建程序复制进 Pages。依赖均随站点提供，页面读取不调用服务端接口。哈希路由允许读者保存地点、年份或人物的链接。

`records.js` 存放可公开的结构化记录。`core.js` 处理通用显示、书目和链接。`life.js`、`chronicle.js`、`history.js` 和 `atlas.js` 提供各页内容，`reader.js` 管理首页、搜索与浏览历史。发布前检查链接指向和字段范围，限制外部资源加载。不要将未经筛选的资料库、临时链接或机器专用地址放入静态目录。

作品书目在 `assets/book-data.js`。每个条目使用稳定的 `id`，含中法文题名、别名、起止年、日期含义、分类、体裁、署名说明、简介、年表和相关作品标识、公开链接及卷内目录。编辑时保持事件和作品标识可解析，核对版本边界。正文和读者界面由 `assets/works.js`、`assets/works.css` 与 `assets/life.js` 配合显示。网页无需加载额外服务。

书目 `intro` 为中文简介，`note` 为版本说明。`partIntros` 与 `parts` 的篇目顺序一一对应。调整目录后按篇目原文网址核对对应关系。`readingGuides` 以作品标识索引，每篇包含主题、问题、细读段落、原文入口、对读作品与理由。跨作品导读 `republique` 独立于书目计数。全文检索优先返回题名，再查篇目、简介和导读。

`sourceTitles` 中的 `editions` 按所引版本编号保存原题，`web` 按引文编号区分同一页面上的不同文章，`versions` 对应书目中的原文网址，`stops` 对应导读选段。年表依卷号和年份生成引用，通信对照表另列题名。测试逐条核对原题在参考文献中的显示。

人物关系保留原有主客体、日期、出处和 `tie` 链接。显示文字中的“甲”“乙”分别替换为资料里记录的两个人。两种阅读方向都按同一事实组织句子。苏菲受洗时，父亲和母亲的两条记录合并显示，两个旧地址仍能分别打开。

保留 `#works?id=…` 和 `#works?topic=…` 旧链接。`#works?view=guides` 打开导读，检索词、分类、起始年代、排序、页码分别使用 `s`、`section`、`period`、`order`、`page`。测试会遍历作品页，核对题名、分辑、来源、分页与专题导读。扩充书目时，按实际核对结果同步更新分项断言。

在仓库根目录执行：

```sh
npm run build:george-sand
npm run validate:sites
node --test tests/george-sand.test.mjs tests/site-maintenance-structure.test.mjs
npm run build:pages
npm run validate:pages
```

检查 `docs/index.html` 到 `docs/GEORGE-SAND/index.html` 的入口。测试直接打开 `#map?id=MAD&who=A&v=2`、浏览器后退、人物检索和书信原文。公开网站使用相对资源路径。

档案馆的构建脚本保留 `docs` 中已有的同名文件。重复构建时，先将自己上次生成的 `docs/GEORGE-SAND` 移到工作区外，再运行 `npm run build:pages`。用 `diff -qr GEORGE-SAND docs/GEORGE-SAND` 确认两处内容一致。GitHub Actions 从干净的检出目录构建。
