export const comparisonPairs = [
  { key: "public", ids: ["liberty-leading-people", "massacre-chios"] },
  { key: "interior", ids: ["women-algiers", "jewish-wedding-morocco"] },
];

export const comparisonImages = {
  "massacre-chios": "./assets/artworks/massacre-chios-unframed.jpg",
};

export const studySources = {
  diary: "https://fr.wikisource.org/wiki/Journal_(Eug%C3%A8ne_Delacroix)/3_septembre_1822",
  pierret: "https://archive.org/details/lettresdeeugened00dela/page/n162/mode/2up",
  sand: "https://collections.louvre.fr/ark:/53355/cl010456384",
  inha: "https://corpus.inha.fr/gaael/doc/cr1b5cc44dd-1083-4e71-a1cb-275ff15658f0.html",
  chantilly: "https://artsandculture.google.com/story/les-carnets-de-voyage-au-maroc-de-delacroix-chateau-de-chantilly/8wWxRHM4S4Go9w?hl=fr",
  chantillyCatalogue: "https://www.musee-conde.fr/fr/notice/ms-390-texte-de6f14f8-a0b4-4d4c-885a-755a4cda7107",
  image: "https://commons.wikimedia.org/wiki/File:Eug%C3%A8ne_Delacroix_-_Album_de_voyage_au_Maroc_-_Google_Art_Project.jpg",
  tanger: "https://collections.louvre.fr/ark:/53355/cl020135237",
  architecture: "https://collections.louvre.fr/ark:/53355/cl020217838",
  weddingNotes: "https://www.musee-conde.fr/fr/notice/est-342-juive-d-alger-eed661f5-caca-4e75-bd32-d7dd8ef12d4f",
  interiors: "https://collections.louvre.fr/ark:/53355/cl020122568",
};

export const notebookImage = {
  src: "./assets/sources/chantilly-travel-leaf.jpg",
  width: 1089,
  height: 1700,
};

export const pierretOriginal = "Il faudrait avoir vingt bras et quarante-huit heures pour donner une idée de tout cela.";

export const studyUi = {
  zh: {
    compare: "双图比较", writing: "日记与书信", notebooks: "1832 年旅行手稿",
    first: "第一件作品", second: "第二件作品", apply: "比较作品", presets: "推荐组合",
    display: "图像显示", original: "原色", grayscale: "灰度", detail: "作品详情", enlarge: "放大",
    observation: "一种读法", catalogue: "馆藏记录", illustration: "图像来源",
    readDiary: "阅读当天的日记", folioGuide: "孔代博物馆 · 第 27 叶导览", weddingEvent: "查看婚礼时间线事件", missionContext: "了解这次外交出访",
    diaryDate: "1822 年 9 月 3 日", diary: "开始写日记", diarySource: "弗拉、皮奥编《日记》第 1 卷，第 1–4 页",
    pierretDate: "1832 年 1 月 25 日 · 丹吉尔", pierret: "德拉克洛瓦致皮埃雷", pierretSource: "比尔蒂编《书信集》，1878 年，第 120–121 页",
    sandDate: "1846 年 10 月 11 日", sand: "乔治·桑致德拉克洛瓦", sandSource: "德拉克洛瓦博物馆 · MD 2012-3",
    inha: "法国国立艺术史研究所 · 德拉克洛瓦致乔治·桑书信 · Ms 236",
    chantilly: "尚蒂伊画册 · 人物与衣饰", chantillySource: "孔代博物馆 · MS 390，第 27 叶",
    tanger: "摩洛哥画册 · 平面图与手记", tangerSource: "卢浮宫 · RF 39050，第 2 叶",
    architecture: "梅克内斯 · 建筑习作", architectureSource: "卢浮宫 · RF 10091，正面",
    notebookToPainting: "从婚礼笔记到画布", weddingNotes: "孔代博物馆 · 婚礼笔记的叶码",
    interiorStudies: "卢浮宫 · 庭院建筑习作及油画关联", weddingEntry: "阅读 2 月 21 日的旅行笔记",
  },
  en: {
    compare: "Compare Paintings", writing: "Diary and Letters", notebooks: "1832 Travel Notebooks",
    first: "First painting", second: "Second painting", apply: "Compare selection", presets: "Suggested pairs",
    display: "Image display", original: "Colour", grayscale: "Grayscale", detail: "Artwork details", enlarge: "Enlarge",
    observation: "One way to read the images", catalogue: "Collection record", illustration: "Image source",
    readDiary: "Read the diary entry", folioGuide: "Musée Condé · A closer look at folio 27", weddingEvent: "See the wedding on the timeline", missionContext: "Explore the diplomatic mission",
    diaryDate: "3 September 1822", diary: "Beginning a diary", diarySource: "Journal, ed. Flat and Piot, vol. 1, pp. 1–4",
    pierretDate: "25 January 1832 · Tangier", pierret: "Delacroix to Pierret", pierretSource: "Letters, ed. Burty, 1878, pp. 120–121",
    sandDate: "11 October 1846", sand: "George Sand to Delacroix", sandSource: "Musée national Eugène-Delacroix · MD 2012-3",
    inha: "Delacroix’s letters to George Sand · INHA Ms 236",
    chantilly: "Chantilly notebook · Figures and dress", chantillySource: "Musée Condé · MS 390, folio 27",
    tanger: "Morocco notebook · A plan and handwritten notes", tangerSource: "Louvre · RF 39050, folio 2",
    architecture: "Meknes · Architectural studies", architectureSource: "Louvre · RF 10091, recto",
    notebookToPainting: "From wedding notes to canvas", weddingNotes: "Musée Condé · Folio references for the wedding notes",
    interiorStudies: "Louvre · Courtyard studies and the later painting", weddingEntry: "Read the 21 February travel notes",
  },
  fr: {
    compare: "Comparer deux tableaux", writing: "Journal et lettres", notebooks: "Carnets de voyage de 1832",
    first: "Premier tableau", second: "Second tableau", apply: "Comparer la sélection", presets: "Paires proposées",
    display: "Affichage des images", original: "Couleur", grayscale: "Niveaux de gris", detail: "Notice de l’œuvre", enlarge: "Agrandir",
    observation: "Une lecture possible", catalogue: "Notice de collection", illustration: "Source de l’image",
    readDiary: "Lire l’entrée du Journal", folioGuide: "Musée Condé · Découvrir le folio 27", weddingEvent: "Voir la noce dans la chronologie", missionContext: "Découvrir la mission diplomatique",
    diaryDate: "3 septembre 1822", diary: "Commencer un journal", diarySource: "Journal, éd. Flat et Piot, t. I, p. 1–4",
    pierretDate: "25 janvier 1832 · Tanger", pierret: "Delacroix à Pierret", pierretSource: "Lettres, éd. Burty, 1878, p. 120–121",
    sandDate: "11 octobre 1846", sand: "George Sand à Delacroix", sandSource: "Musée national Eugène-Delacroix · MD 2012-3",
    inha: "Lettres de Delacroix à George Sand · INHA Ms 236",
    chantilly: "Carnet de Chantilly · Figures et vêtements", chantillySource: "Musée Condé · MS 390, folio 27",
    tanger: "Carnet du Maroc · Un plan et des notes manuscrites", tangerSource: "Louvre · RF 39050, folio 2",
    architecture: "Meknès · Études d’architecture", architectureSource: "Louvre · RF 10091, recto",
    notebookToPainting: "Des notes sur une noce au tableau", weddingNotes: "Musée Condé · Renvois aux feuillets de la noce",
    interiorStudies: "Louvre · Études de cour et tableau ultérieur", weddingEntry: "Lire les notes de voyage du 21 février",
  },
};

export function resolveComparison(works, leftId, rightId) {
  const defaults = comparisonPairs[0].ids;
  const left = works.find((work) => work.id === leftId) || works.find((work) => work.id === defaults[0]);
  const right = works.find((work) => work.id === rightId && work !== left)
    || works.find((work) => work.id === defaults[1] && work !== left)
    || works.find((work) => work !== left);
  const pair = comparisonPairs.find(({ ids }) => ids.includes(left.id) && ids.includes(right.id));
  return { left, right, pair };
}
