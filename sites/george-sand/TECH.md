# 运行与维护

`index.html` 和 `assets/` 是完整的静态站。按 `site.config.json` 构建到 `GEORGE-SAND/`，由档案馆构建程序复制进 Pages。依赖均随站点提供，页面读取不调用服务端接口。哈希路由允许读者保存地点、年份或人物的链接。

`records.js` 存放可公开的结构化记录。`core.js` 处理通用显示、书目和链接。`life.js`、`chronicle.js`、`history.js` 和 `atlas.js` 提供各页内容，`reader.js` 管理首页、搜索与浏览历史。发布前检查链接指向和字段范围，限制外部资源加载。不要将未经筛选的资料库、临时链接或机器专用地址放入静态目录。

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
