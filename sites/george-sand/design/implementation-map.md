# 阅读界面与实现

沿用既有中文阅读界面的字形、纸色、布局和静态地图。全站字号与间距见 [DESIGN.md](../DESIGN.md)。

| 页面 | 维护位置 | 核对重点 |
| --- | --- | --- |
| 首页和搜索 | index.html，assets/reader.js | 肖像来源、两条阅读路径、中文与法文检索 |
| 年表和作品 | assets/life.js，assets/chronicle.js | 生平阶段、年份、事件和作品互相链接 |
| 人物与书信 | assets/history.js | 姓名、通信双方、日期和版本 |
| 地图 | assets/atlas.js，assets/pages.css | 地图左下统一图注、地点经历、展开来源和返回地图 |
| 通用组件 | assets/core.js，assets/reader.css | 正文、链接、焦点和长书名换行 |

宽屏对照地图与经历，窄屏按阅读顺序排列。每次调整都在真实的地点页检查正文的行长、法文地名和可点击范围。
