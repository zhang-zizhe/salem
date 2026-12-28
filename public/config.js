const GAME={
  "id": "salem",
  "zh": "女巫镇",
  "title": "Salem 1692",
  "tag": "THE WITCH TRIALS",
  "seats": "2–12",
  "duration": "20–40",
  "genre": [
    "身份推理",
    "Deduction"
  ],
  "credit": "Travis Hancock",
  "names": [
    [
      "松林",
      "金色",
      "月下",
      "薄雾",
      "花园",
      "夜行",
      "南瓜",
      "橡木",
      "午夜",
      "困困"
    ],
    [
      "乌鸦",
      "小猫",
      "猎人",
      "旅人",
      "月桂",
      "药师",
      "诗人",
      "铃铛",
      "狐狸",
      "水手"
    ]
  ],
  "crest": "<g fill=\"#f8d696\"><path d=\"M141 4a19 19 0 1 0 12 27A16 16 0 0 1 141 4\"/><path d=\"M148 5l2 9 7 2-7 2-2 8-2-8-7-2 7-2zM164 1l1 4 4 1-4 1-1 5-1-5-4-1 4-1z\"/></g>",
  "version": "2.0.1",
  avatar:()=>art(15)
};
const art=n=>`<i class="art" style="--x:${(n%4)*100/3}%;--y:${Math.floor(n/4)*100/3}%"></i>`;
