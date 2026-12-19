// Real data for the hero pipeline animation. Generated from Local Review Intelligence:
// questions from local_ai_agent/data/rag_cases.json, token IDs from each model's own tokenizer
// (mxbai-embed-large and Llama 3.2), retrieved reviews and answers from
// public/evidence/local-review-intelligence-evaluation-report.json. Dot positions are illustrative.
export const PIPELINE = {
 "laptop": "<svg class=\"p-laptop\" viewBox=\"0 0 440 290\" aria-hidden=\"true\"><path class=\"shell\" d=\"M64 199V22a14 14 0 0 1 14-14h284a14 14 0 0 1 14 14V199z\"/><path class=\"screen\" d=\"M68 193V22a10 10 0 0 1 10-10h284a10 10 0 0 1 10 10V193z\"/><rect class=\"island-m\" x=\"217\" y=\"13.7\" width=\"6\" height=\"6.1\"/><circle class=\"island-l\" cx=\"217\" cy=\"16.75\" r=\"3.05\"/><circle class=\"island-r\" cx=\"223\" cy=\"16.75\" r=\"3.05\"/><circle class=\"island-dot\" cx=\"205.5\" cy=\"16.75\" r=\"1.35\"/><circle class=\"island-cam\" cx=\"222.2\" cy=\"16.75\" r=\"1.1\"/><path class=\"shell\" d=\"M64 202H376L425 263.5Q426.5 266 422.5 266H17.5Q13.5 266 15 263.5Z\"/><path class=\"lip\" d=\"M17 266H423L418 270H22Z\"/><path class=\"notch\" d=\"M201 266Q220 270.2 239 266\"/><rect class=\"hinge\" x=\"72\" y=\"199\" width=\"296\" height=\"3\" rx=\"1.5\"/><polygon class=\"key\" points=\"90.6,207.0 107.3,207.0 103.7,212.4 86.4,212.4\"/><polygon class=\"key\" points=\"108.4,207.0 125.1,207.0 122.1,212.4 104.8,212.4\"/><polygon class=\"key\" points=\"126.2,207.0 142.9,207.0 140.4,212.4 123.2,212.4\"/><polygon class=\"key\" points=\"144.0,207.0 160.7,207.0 158.8,212.4 141.5,212.4\"/><polygon class=\"key\" points=\"161.8,207.0 178.5,207.0 177.2,212.4 159.9,212.4\"/><polygon class=\"key\" points=\"179.6,207.0 196.3,207.0 195.6,212.4 178.3,212.4\"/><polygon class=\"key\" points=\"197.4,207.0 214.1,207.0 213.9,212.4 196.7,212.4\"/><polygon class=\"key\" points=\"215.2,207.0 231.9,207.0 232.3,212.4 215.0,212.4\"/><polygon class=\"key\" points=\"233.0,207.0 249.7,207.0 250.7,212.4 233.4,212.4\"/><polygon class=\"key\" points=\"250.8,207.0 267.5,207.0 269.1,212.4 251.8,212.4\"/><polygon class=\"key\" points=\"268.6,207.0 285.3,207.0 287.4,212.4 270.2,212.4\"/><polygon class=\"key\" points=\"286.4,207.0 303.1,207.0 305.8,212.4 288.5,212.4\"/><polygon class=\"key\" points=\"304.2,207.0 320.9,207.0 324.2,212.4 306.9,212.4\"/><polygon class=\"key\" points=\"322.0,207.0 349.4,207.0 353.6,212.4 325.3,212.4\"/><polygon class=\"key\" points=\"85.4,213.7 113.9,213.7 110.6,219.1 81.2,219.1\"/><polygon class=\"key\" points=\"115.0,213.7 132.4,213.7 129.7,219.1 111.7,219.1\"/><polygon class=\"key\" points=\"133.5,213.7 151.0,213.7 148.8,219.1 130.8,219.1\"/><polygon class=\"key\" points=\"152.1,213.7 169.5,213.7 167.9,219.1 149.9,219.1\"/><polygon class=\"key\" points=\"170.6,213.7 188.0,213.7 187.0,219.1 169.0,219.1\"/><polygon class=\"key\" points=\"189.1,213.7 206.5,213.7 206.1,219.1 188.1,219.1\"/><polygon class=\"key\" points=\"207.6,213.7 225.0,213.7 225.2,219.1 207.2,219.1\"/><polygon class=\"key\" points=\"226.1,213.7 243.5,213.7 244.3,219.1 226.3,219.1\"/><polygon class=\"key\" points=\"244.6,213.7 262.0,213.7 263.4,219.1 245.4,219.1\"/><polygon class=\"key\" points=\"263.1,213.7 280.5,213.7 282.4,219.1 264.5,219.1\"/><polygon class=\"key\" points=\"281.6,213.7 299.1,213.7 301.5,219.1 283.5,219.1\"/><polygon class=\"key\" points=\"300.2,213.7 317.6,213.7 320.6,219.1 302.6,219.1\"/><polygon class=\"key\" points=\"318.7,213.7 336.1,213.7 339.7,219.1 321.7,219.1\"/><polygon class=\"key\" points=\"337.2,213.7 354.6,213.7 358.8,219.1 340.8,219.1\"/><polygon class=\"key\" points=\"80.2,220.4 115.5,220.4 112.4,225.8 76.0,225.8\"/><polygon class=\"key\" points=\"116.6,220.4 134.7,220.4 132.1,225.8 113.5,225.8\"/><polygon class=\"key\" points=\"135.8,220.4 153.8,220.4 151.8,225.8 133.2,225.8\"/><polygon class=\"key\" points=\"154.9,220.4 173.0,220.4 171.6,225.8 152.9,225.8\"/><polygon class=\"key\" points=\"174.1,220.4 192.1,220.4 191.3,225.8 172.7,225.8\"/><polygon class=\"key\" points=\"193.2,220.4 211.3,220.4 211.1,225.8 192.4,225.8\"/><polygon class=\"key\" points=\"212.4,220.4 230.5,220.4 230.8,225.8 212.2,225.8\"/><polygon class=\"key\" points=\"231.6,220.4 249.6,220.4 250.5,225.8 231.9,225.8\"/><polygon class=\"key\" points=\"250.7,220.4 268.8,220.4 270.3,225.8 251.6,225.8\"/><polygon class=\"key\" points=\"269.9,220.4 288.0,220.4 290.0,225.8 271.4,225.8\"/><polygon class=\"key\" points=\"289.1,220.4 307.1,220.4 309.8,225.8 291.1,225.8\"/><polygon class=\"key\" points=\"308.2,220.4 326.3,220.4 329.5,225.8 310.9,225.8\"/><polygon class=\"key\" points=\"74.9,227.1 121.1,227.1 118.2,232.5 70.7,232.5\"/><polygon class=\"key\" points=\"122.2,227.1 140.7,227.1 138.5,232.5 119.3,232.5\"/><polygon class=\"key\" points=\"141.8,227.1 160.4,227.1 158.7,232.5 139.6,232.5\"/><polygon class=\"key\" points=\"161.5,227.1 180.1,227.1 179.0,232.5 159.8,232.5\"/><polygon class=\"key\" points=\"181.2,227.1 199.8,227.1 199.2,232.5 180.1,232.5\"/><polygon class=\"key\" points=\"200.9,227.1 219.4,227.1 219.4,232.5 200.3,232.5\"/><polygon class=\"key\" points=\"220.6,227.1 239.1,227.1 239.7,232.5 220.6,232.5\"/><polygon class=\"key\" points=\"240.2,227.1 258.8,227.1 259.9,232.5 240.8,232.5\"/><polygon class=\"key\" points=\"259.9,227.1 278.5,227.1 280.2,232.5 261.0,232.5\"/><polygon class=\"key\" points=\"279.6,227.1 298.2,227.1 300.4,232.5 281.3,232.5\"/><polygon class=\"key\" points=\"299.3,227.1 317.8,227.1 320.7,232.5 301.5,232.5\"/><polygon class=\"key\" points=\"318.9,227.1 365.1,227.1 369.3,232.5 321.8,232.5\"/><polygon class=\"key\" points=\"69.7,233.8 90.2,233.8 86.5,239.2 65.5,239.2\"/><polygon class=\"key\" points=\"91.3,233.8 111.7,233.8 108.7,239.2 87.6,239.2\"/><polygon class=\"key\" points=\"112.8,233.8 133.3,233.8 130.8,239.2 109.8,239.2\"/><polygon class=\"key\" points=\"134.4,233.8 161.3,233.8 159.6,239.2 131.9,239.2\"/><polygon class=\"key\" points=\"162.4,233.8 277.6,233.8 279.3,239.2 160.7,239.2\"/><polygon class=\"key\" points=\"278.7,233.8 305.6,233.8 308.1,239.2 280.4,239.2\"/><polygon class=\"key\" points=\"306.7,233.8 327.2,233.8 330.2,239.2 309.2,239.2\"/><polygon class=\"key\" points=\"328.3,233.8 348.7,233.8 352.4,239.2 331.3,239.2\"/><polygon class=\"key\" points=\"349.8,233.8 370.3,233.8 374.5,239.2 353.5,239.2\"/><polygon class=\"enter\" points=\"327.4,220.4 359.8,220.4 364.0,225.8 330.6,225.8\"/><path class=\"pad\" d=\"M157.0 243.5H283.0Q286.0 243.5 286.6 246.5L291.4 258.5Q292.0 261.5 289.0 261.5H151.0Q148.0 261.5 148.6 258.5L153.4 246.5Q154.0 243.5 157.0 243.5Z\"/></svg>",
 "dots": [
  [
   311.0,
   96.2
  ],
  [
   26.9,
   114.7
  ],
  [
   153.4,
   88.3
  ],
  [
   141.8,
   130.7
  ],
  [
   24.2,
   137.7
  ],
  [
   232.3,
   90.0
  ],
  [
   74.3,
   40.0
  ],
  [
   71.2,
   98.7
  ],
  [
   300.9,
   101.8
  ],
  [
   179.9,
   96.1
  ],
  [
   179.7,
   41.2
  ],
  [
   38.3,
   43.0
  ],
  [
   184.4,
   13.9
  ],
  [
   32.3,
   63.1
  ],
  [
   55.4,
   40.7
  ],
  [
   124.5,
   50.5
  ],
  [
   300.6,
   47.0
  ],
  [
   96.8,
   46.2
  ],
  [
   140.7,
   88.7
  ],
  [
   168.1,
   78.4
  ],
  [
   285.4,
   60.3
  ],
  [
   67.9,
   134.4
  ],
  [
   44.1,
   138.6
  ],
  [
   237.9,
   31.3
  ],
  [
   141.3,
   19.7
  ],
  [
   166.4,
   116.7
  ],
  [
   322.3,
   70.3
  ],
  [
   56.2,
   60.2
  ],
  [
   115.7,
   39.7
  ],
  [
   256.6,
   30.6
  ],
  [
   198.3,
   99.3
  ],
  [
   280.0,
   44.9
  ],
  [
   143.1,
   64.7
  ],
  [
   176.9,
   77.6
  ],
  [
   342.2,
   26.4
  ],
  [
   184.9,
   77.3
  ],
  [
   104.9,
   108.9
  ],
  [
   118.9,
   118.7
  ],
  [
   295.4,
   116.8
  ],
  [
   334.8,
   52.1
  ],
  [
   208.7,
   28.2
  ],
  [
   47.7,
   47.4
  ],
  [
   160.1,
   103.0
  ],
  [
   262.4,
   47.5
  ],
  [
   260.6,
   101.5
  ],
  [
   321.1,
   55.7
  ],
  [
   316.3,
   123.2
  ],
  [
   67.7,
   123.6
  ],
  [
   141.6,
   109.3
  ],
  [
   37.3,
   93.1
  ],
  [
   309.1,
   104.7
  ],
  [
   155.9,
   78.4
  ],
  [
   319.6,
   131.4
  ],
  [
   48.4,
   111.4
  ],
  [
   175.3,
   126.5
  ],
  [
   98.0,
   105.3
  ],
  [
   121.2,
   96.6
  ],
  [
   313.3,
   29.7
  ],
  [
   81.3,
   129.1
  ],
  [
   23.8,
   18.3
  ],
  [
   289.4,
   24.7
  ],
  [
   146.7,
   123.0
  ],
  [
   163.8,
   19.7
  ],
  [
   11.8,
   104.9
  ],
  [
   189.6,
   56.4
  ],
  [
   92.1,
   120.8
  ],
  [
   260.5,
   94.0
  ],
  [
   96.0,
   88.8
  ],
  [
   78.2,
   56.5
  ],
  [
   191.7,
   88.8
  ],
  [
   86.1,
   63.4
  ],
  [
   47.7,
   59.5
  ],
  [
   280.9,
   132.8
  ],
  [
   192.6,
   112.8
  ],
  [
   286.3,
   69.0
  ],
  [
   79.6,
   76.5
  ],
  [
   57.8,
   29.3
  ],
  [
   129.1,
   92.3
  ],
  [
   200.9,
   31.4
  ],
  [
   283.5,
   141.8
  ],
  [
   305.8,
   89.2
  ],
  [
   133.7,
   111.2
  ],
  [
   230.4,
   41.8
  ],
  [
   66.8,
   39.5
  ],
  [
   337.9,
   41.3
  ],
  [
   89.6,
   105.9
  ],
  [
   107.1,
   117.0
  ],
  [
   124.2,
   79.6
  ],
  [
   17.9,
   92.3
  ],
  [
   219.4,
   80.0
  ],
  [
   191.6,
   38.4
  ],
  [
   248.9,
   97.6
  ],
  [
   114.8,
   109.4
  ],
  [
   185.2,
   103.3
  ],
  [
   163.2,
   92.2
  ],
  [
   137.1,
   118.2
  ],
  [
   269.5,
   119.2
  ],
  [
   144.2,
   73.9
  ],
  [
   42.4,
   18.1
  ],
  [
   71.6,
   69.0
  ],
  [
   147.8,
   35.4
  ],
  [
   290.6,
   104.3
  ],
  [
   26.6,
   89.5
  ],
  [
   211.3,
   18.4
  ],
  [
   263.1,
   111.1
  ],
  [
   246.2,
   109.7
  ],
  [
   148.0,
   103.9
  ],
  [
   346.8,
   127.4
  ],
  [
   238.4,
   21.9
  ],
  [
   269.0,
   137.4
  ],
  [
   298.7,
   125.4
  ],
  [
   69.0,
   57.8
  ],
  [
   222.3,
   115.9
  ],
  [
   255.7,
   83.2
  ],
  [
   274.2,
   64.4
  ],
  [
   177.9,
   26.5
  ],
  [
   40.2,
   124.7
  ],
  [
   36.8,
   115.2
  ],
  [
   299.8,
   81.9
  ],
  [
   105.5,
   35.2
  ],
  [
   274.0,
   74.9
  ],
  [
   338.3,
   77.2
  ],
  [
   222.5,
   56.7
  ]
 ],
 "cases": [
  {
   "id": "undercooked-centers",
   "question": "What signs of an undercooked center are reported?",
   "focus": {
    "bert": [
     "under",
     "##co",
     "##oked"
    ],
    "llama": [
     "under",
     "cooked"
    ]
   },
   "bert": [
    [
     "[CLS]",
     101
    ],
    [
     "what",
     2054
    ],
    [
     "signs",
     5751
    ],
    [
     "of",
     1997
    ],
    [
     "an",
     2019
    ],
    [
     "under",
     2104
    ],
    [
     "##co",
     3597
    ],
    [
     "##oked",
     23461
    ],
    [
     "center",
     2415
    ],
    [
     "are",
     2024
    ],
    [
     "reported",
     2988
    ],
    [
     "?",
     1029
    ],
    [
     "[SEP]",
     102
    ]
   ],
   "llama": [
    [
     "What",
     3923
    ],
    [
     " signs",
     12195
    ],
    [
     " of",
     315
    ],
    [
     " an",
     459
    ],
    [
     " under",
     1234
    ],
    [
     "cooked",
     99797
    ],
    [
     " center",
     4219
    ],
    [
     " are",
     527
    ],
    [
     " reported",
     5068
    ],
    [
     "?",
     30
    ]
   ],
   "retrieved": [
    {
     "id": "review_1a2835",
     "title": "Unmelted cheese in the center"
    },
    {
     "id": "review_283607",
     "title": "Cold center burnt edges"
    },
    {
     "id": "review_43cc47",
     "title": "Undercooked in the middle"
    },
    {
     "id": "review_e8050c",
     "title": "Doughy and undercooked"
    },
    {
     "id": "review_8c0489",
     "title": "Weird aftertaste"
    }
   ],
   "cited": 4,
   "query": [
    136,
    100
   ],
   "hits": [
    77,
    48,
    81,
    18,
    106
   ],
   "stream": [
    "Based",
    " on",
    " the",
    " supplied",
    " reviews",
    ",",
    " signs",
    " of",
    " an",
    " under",
    "cooked",
    " center",
    " reported",
    " include",
    ":\n\n",
    "-",
    " Un",
    "m",
    "elt",
    "ed",
    " cheese",
    " [",
    "1",
    "]\n",
    "-",
    " Cold",
    " center",
    " [",
    "2",
    "]\n",
    "-",
    " Under",
    "m",
    "elt",
    "ed",
    " cheese",
    " [",
    "3",
    "]\n",
    "-",
    " Dough",
    "y",
    " and",
    " under",
    "cooked",
    " crust",
    " [",
    "4",
    "]\n\n",
    "Note",
    " that",
    " these",
    " signs",
    " are",
    " mentioned",
    " in",
    " different",
    " reviews",
    ",",
    " but",
    " they",
    " all",
    " seem",
    " to",
    " indicate",
    " a",
    " problem",
    " with",
    " the",
    " cooking",
    " process",
    "."
   ],
   "answers": [
    "Unmelted cheese",
    "Cold center",
    "Undermelted cheese",
    "Doughy and undercooked crust"
   ]
  },
  {
   "id": "parking-abstention",
   "question": "Is customer parking available at the restaurant?",
   "focus": {
    "bert": [
     "parking"
    ],
    "llama": [
     "parking"
    ]
   },
   "check": {
    "term": "parking",
    "text": "not mentioned in any of the 5"
   },
   "bert": [
    [
     "[CLS]",
     101
    ],
    [
     "is",
     2003
    ],
    [
     "customer",
     8013
    ],
    [
     "parking",
     5581
    ],
    [
     "available",
     2800
    ],
    [
     "at",
     2012
    ],
    [
     "the",
     1996
    ],
    [
     "restaurant",
     4825
    ],
    [
     "?",
     1029
    ],
    [
     "[SEP]",
     102
    ]
   ],
   "llama": [
    [
     "Is",
     3957
    ],
    [
     " customer",
     6130
    ],
    [
     " parking",
     13217
    ],
    [
     " available",
     2561
    ],
    [
     " at",
     520
    ],
    [
     " the",
     279
    ],
    [
     " restaurant",
     10960
    ],
    [
     "?",
     30
    ]
   ],
   "retrieved": [
    {
     "id": "review_ad6e45",
     "title": "Innovative toppings"
    },
    {
     "id": "review_9a960b",
     "title": "Excellent customer service"
    },
    {
     "id": "review_9065fb",
     "title": "Dirty restaurant"
    },
    {
     "id": "review_010899",
     "title": "Too noisy for conversation"
    },
    {
     "id": "review_4306c4",
     "title": "Not worth the wait"
    }
   ],
   "cited": 0,
   "query": [
    328,
    108
   ],
   "hits": [
    46,
    50,
    0,
    52,
    107
   ],
   "abstain": true,
   "answer": "I could not find any reviews matching the current question and filters."
  }
 ]
};
