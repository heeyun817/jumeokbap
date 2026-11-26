// Browser copy of packages/core/src/scoring.ts for the standalone file:// preview.
const scoring = (() => {
const GOALS = [
    {
        id: 'weight-loss',
        name: '체중 감량'
    },
    {
        id: 'muscle-gain',
        name: '근육 증량'
    },
    {
        id: 'low-sugar',
        name: '저당'
    },
    {
        id: 'low-sodium',
        name: '저나트륨'
    },
    {
        id: 'high-protein',
        name: '고단백'
    }
];
const DENSITY_KCAL_FLOOR = 100;
const PER_CATEGORY = (meal, snack, drink)=>({
        식사: meal,
        간식: snack,
        음료: drink
    });
const METRICS = {
    kcal: {
        id: 'kcal',
        name: '열량',
        unit: 'kcal',
        needs: [
            'kcal'
        ],
        value: (n)=>n.kcal,
        curve: PER_CATEGORY([
            [
                350,
                1
            ],
            [
                900,
                0
            ]
        ], [
            [
                100,
                1
            ],
            [
                450,
                0
            ]
        ], [
            [
                20,
                1
            ],
            [
                400,
                0
            ]
        ])
    },
    kcalForGain: {
        id: 'kcalForGain',
        name: '열량 충분',
        unit: 'kcal',
        needs: [
            'kcal'
        ],
        value: (n)=>n.kcal,
        curve: PER_CATEGORY([
            [
                250,
                0
            ],
            [
                500,
                1
            ],
            [
                900,
                1
            ],
            [
                1300,
                0
            ]
        ], [
            [
                100,
                0
            ],
            [
                200,
                1
            ],
            [
                450,
                1
            ],
            [
                700,
                0
            ]
        ], [
            [
                50,
                0
            ],
            [
                150,
                1
            ],
            [
                450,
                1
            ],
            [
                700,
                0
            ]
        ])
    },
    protein: {
        id: 'protein',
        name: '단백질',
        unit: 'g',
        needs: [
            'protein'
        ],
        value: (n)=>n.protein,
        curve: PER_CATEGORY([
            [
                5,
                0
            ],
            [
                35,
                1
            ]
        ], [
            [
                2,
                0
            ],
            [
                20,
                1
            ]
        ], [
            [
                0,
                0
            ],
            [
                20,
                1
            ]
        ])
    },
    proteinDensity: {
        id: 'proteinDensity',
        name: '단백질 밀도',
        unit: 'g/100kcal',
        needs: [
            'protein',
            'kcal'
        ],
        value: (n)=>n.protein / Math.max(n.kcal, DENSITY_KCAL_FLOOR) * 100,
        curve: PER_CATEGORY([
            [
                2,
                0
            ],
            [
                10,
                1
            ]
        ], [
            [
                2,
                0
            ],
            [
                10,
                1
            ]
        ], [
            [
                2,
                0
            ],
            [
                10,
                1
            ]
        ])
    },
    sugar: {
        id: 'sugar',
        name: '당류',
        unit: 'g',
        needs: [
            'sugar'
        ],
        value: (n)=>n.sugar,
        curve: PER_CATEGORY([
            [
                3,
                1
            ],
            [
                25,
                0
            ]
        ], [
            [
                2,
                1
            ],
            [
                25,
                0
            ]
        ], [
            [
                1,
                1
            ],
            [
                50,
                0
            ]
        ])
    },
    sodium: {
        id: 'sodium',
        name: '나트륨',
        unit: 'mg',
        needs: [
            'sodium'
        ],
        value: (n)=>n.sodium,
        curve: PER_CATEGORY([
            [
                400,
                1
            ],
            [
                1500,
                0
            ]
        ], [
            [
                100,
                1
            ],
            [
                600,
                0
            ]
        ], [
            [
                20,
                1
            ],
            [
                300,
                0
            ]
        ])
    },
    satFat: {
        id: 'satFat',
        name: '포화지방',
        unit: 'g',
        needs: [
            'satFat'
        ],
        value: (n)=>n.satFat,
        curve: PER_CATEGORY([
            [
                3,
                1
            ],
            [
                15,
                0
            ]
        ], [
            [
                1,
                1
            ],
            [
                10,
                0
            ]
        ], [
            [
                0.5,
                1
            ],
            [
                10,
                0
            ]
        ])
    }
};
const GOAL_COMPONENTS = {
    'weight-loss': [
        {
            metric: 'kcal',
            weight: 50
        },
        {
            metric: 'proteinDensity',
            weight: 30
        },
        {
            metric: 'sugar',
            weight: 20
        }
    ],
    'muscle-gain': [
        {
            metric: 'protein',
            weight: 45
        },
        {
            metric: 'kcalForGain',
            weight: 20
        },
        {
            metric: 'sugar',
            weight: 20
        },
        {
            metric: 'satFat',
            weight: 15
        }
    ],
    'low-sugar': [
        {
            metric: 'sugar',
            weight: 80
        },
        {
            metric: 'kcal',
            weight: 20
        }
    ],
    'low-sodium': [
        {
            metric: 'sodium',
            weight: 80
        },
        {
            metric: 'kcal',
            weight: 20
        }
    ],
    'high-protein': [
        {
            metric: 'protein',
            weight: 60
        },
        {
            metric: 'proteinDensity',
            weight: 40
        }
    ]
};
function evaluateCurve(curve, x) {
    const first = curve[0];
    const last = curve[curve.length - 1];
    if (!first || !last) throw new Error('empty curve');
    if (x <= first[0]) return first[1];
    if (x >= last[0]) return last[1];
    for(let i = 1; i < curve.length; i++){
        const [x1, y1] = curve[i];
        const [x0, y0] = curve[i - 1];
        if (x <= x1) return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
    }
    return last[1];
}
function scoreProduct(product, goal) {
    const n = product.nutrition;
    const parts = GOAL_COMPONENTS[goal];
    const missing = new Set();
    for (const { metric } of parts){
        for (const key of METRICS[metric].needs)if (n[key] === null) missing.add(key);
    }
    if (missing.size > 0) return {
        scored: false,
        missing: [
            ...missing
        ]
    };
    const components = parts.map(({ metric, weight })=>{
        const m = METRICS[metric];
        const value = m.value(n);
        const fraction = evaluateCurve(m.curve[product.category], value);
        return {
            metric,
            name: m.name,
            value,
            unit: m.unit,
            points: Math.round(fraction * weight),
            maxPoints: weight
        };
    });
    return {
        scored: true,
        score: components.reduce((sum, c)=>sum + c.points, 0),
        components
    };
}
function rankProducts(products, goal) {
    const results = products.map((product)=>({
            product,
            result: scoreProduct(product, goal)
        }));
    const scored = results.filter((r)=>r.result.scored).sort((a, b)=>b.result.score - a.result.score);
    const unscored = results.filter((r)=>!r.result.scored);
    const ranked = [];
    scored.forEach((r, i)=>{
        const prev = ranked[i - 1];
        const tied = prev?.result.scored && prev.result.score === r.result.score;
        ranked.push({
            ...r,
            rank: tied ? prev.rank : i + 1
        });
    });
    return [
        ...ranked,
        ...unscored.map((r)=>({
                ...r,
                rank: null
            }))
    ];
}

return {GOALS, GOAL_COMPONENTS, METRICS, scoreProduct};
})();
