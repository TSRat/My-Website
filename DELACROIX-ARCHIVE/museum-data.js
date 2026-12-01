export const exhibition = {
  id: "painting-revolution",
  workId: "liberty-leading-people",
  eventId: "1830-july-revolution",
  nextEventId: "1831-liberty-salon",
  sourceIds: ["louvre-liberty", "petit-palais-july", "carnavalet-declaration", "louvre-reading"],
};

export const exhibitionEvents = {
  [exhibition.eventId]: { copyKey: "revolution", sources: ["petit-palais-july", "petit-palais-july", "carnavalet-declaration"] },
  [exhibition.nextEventId]: { copyKey: "salon", sources: ["louvre-liberty", "louvre-liberty"] },
};

export const exhibitionSources = {
  "louvre-liberty": {
    url: "https://collections.louvre.fr/ark:/53355/cl010065872",
    label: { zh: "卢浮宫藏品记录 · RF 129", en: "Louvre collection record · RF 129", fr: "Notice du Louvre · RF 129" },
    locator: { zh: "物理特征、创作日期与作品历史", en: "Physical characteristics, date and object history", fr: "Caractéristiques matérielles, date et historique" },
  },
  "petit-palais-july": {
    url: "https://www.petitpalais.paris.fr/sites/default/files/content/press-kits/dp_parisromantique_fr.pdf#page=9",
    label: { zh: "小皇宫《浪漫主义的巴黎》展览资料", en: "Petit Palais exhibition guide · Romantic Paris", fr: "Dossier d’exposition du Petit Palais · Paris romantique" },
    locator: { zh: "第 9 页「1830 年，革命中的巴黎」", en: "Page 9, “1830, Paris in revolution”", fr: "P. 9, « 1830, le Paris des révolutions »" },
  },
  "carnavalet-declaration": {
    url: "https://www.parismuseescollections.paris.fr/fr/musee-carnavalet/oeuvres/ndeg-30-declaration-de-la-chambre-des-deputes",
    label: { zh: "卡纳瓦莱博物馆藏《众议院宣言》", en: "Musée Carnavalet · Declaration of the Chamber of Deputies", fr: "Musée Carnavalet · Déclaration de la Chambre des députés" },
    locator: { zh: "1830 年 8 月 7 日，馆藏号 AFF3516，文献转录", en: "7 August 1830, AFF3516, transcription", fr: "7 août 1830, AFF3516, transcription de la notice" },
  },
  "louvre-reading": {
    url: "https://www.louvre.fr/decouvrir/les-parcours-de-visite/chefs-d-oeuvre-du-louvre/romantisme-actualite-et-sensualite",
    label: { zh: "卢浮宫导览 ·《自由引导人民》", en: "Louvre gallery guide · Liberty Leading the People", fr: "Parcours du Louvre · La Liberté guidant le peuple" },
    locator: { zh: "作品段落，关于七月革命和自由的拟人形象", en: "Artwork section on July 1830 and the figure of Liberty", fr: "Section sur les journées de Juillet et l’allégorie de la Liberté" },
  },
};

export const museumUi = {
  zh: {
    museumName: "德拉克洛瓦数字美术馆",
    portraitCredit: "皮埃尔·珀蒂摄，1862年。",
    backGallery: "返回展厅",
    home: "首页", gallery: "展厅", studio: "工作室", lab: "实验室",
    viewWorks: "浏览作品", exhibition: "专题展览", openExhibition: "进入专题",
    viewWork: "查看作品档案", openLab: "开始观看实验", studioNav: "工作室目录",
    historyEvent: "读七月革命事件", salonEvent: "读 1831 年沙龙事件",
    chronology: "事件经过",
    sources: "作品与史料出处", accession: "馆藏编号", advanced: "更多观察与笔记",
    imageMode: "画面模式", original: "原色", grayscale: "灰度", overlay: "构图标注",
    showObservation: "看一种观察结果", digitalImage: "灰度取自本站数字图像。构图线是编辑标注。",
  },
  en: {
    museumName: "Delacroix Digital Museum",
    portraitCredit: "Photograph by Pierre Petit, 1862.",
    backGallery: "Back to the gallery",
    home: "Home", gallery: "Gallery", studio: "Studio", lab: "Laboratory",
    viewWorks: "Browse the works", exhibition: "Exhibition", openExhibition: "Enter the exhibition",
    viewWork: "Open the artwork record", openLab: "Start the viewing exercise", studioNav: "Studio contents",
    historyEvent: "Read the July Revolution dossier", salonEvent: "Read the 1831 Salon dossier",
    chronology: "What happened",
    sources: "Artwork and historical sources", accession: "Inventory number", advanced: "More ways to look and take notes",
    imageMode: "Image mode", original: "Original colour", grayscale: "Grayscale", overlay: "Composition guide",
    showObservation: "See one possible observation", digitalImage: "Grayscale is based on this digital image. The composition guides are editorial annotations.",
  },
  fr: {
    museumName: "Musée numérique Delacroix",
    portraitCredit: "Photographie de Pierre Petit, 1862.",
    backGallery: "Retour à la galerie",
    home: "Accueil", gallery: "Galerie", studio: "Atelier", lab: "Laboratoire",
    viewWorks: "Parcourir les œuvres", exhibition: "Exposition", openExhibition: "Entrer dans l’exposition",
    viewWork: "Consulter la notice de l’œuvre", openLab: "Commencer l’exercice du regard", studioNav: "Sommaire de l’atelier",
    historyEvent: "Lire le dossier sur la révolution de Juillet", salonEvent: "Lire le dossier sur le Salon de 1831",
    chronology: "Déroulement",
    sources: "Sources de l’œuvre et du contexte historique", accession: "Numéro d’inventaire", advanced: "Autres pistes d’observation et notes",
    imageMode: "Mode d’affichage", original: "Couleur d’origine", grayscale: "Niveaux de gris", overlay: "Repère de composition",
    showObservation: "Lire une piste d’observation", digitalImage: "Les niveaux de gris proviennent de cette image numérique. Les tracés de composition sont des annotations éditoriales.",
  },
};
