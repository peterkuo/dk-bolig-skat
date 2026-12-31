'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "dk-bolig-skat",
  "revision": "1.1.0",
  "mode": "production",
  "templates": [
    "A",
    "B"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "DK",
    "jurisdiction": "Denmark (DK — Vurderingsstyrelsen & Skattestyrelsen)",
    "taxYear": 2026,
    "effectiveFrom": "2026-01-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-15",
    "authority": "Vurderingsstyrelsen & Skattestyrelsen (vurderingsportalen.dk / skat.dk)",
    "officialUrl": "https://www.vurderingsportalen.dk/ejerbolig/boligskat/",
    "checkedAt": "2026-12-31",
    "timeZone": "Europe/Copenhagen",
    "sources": [
      "Vurderingsstyrelsen (Vurderingsportalen.dk) — Boligskattereglerne: 20% forsigtighedsprincip (80% beskatningsgrundlag), 5,1‰ / 14,0‰ ejendomsværdiskat og kommunal grundskyld.",
      "Skattestyrelsen (Skat.dk) — Ejendomsværdiskat 2026–2027: Progressionsgrænse DKK 9.007.000 af beskatningsgrundlaget (svarende til DKK 11.258.750 ejendomsværdi)."
    ],
    "exclusions": [
      "Does not model individual transitional tax rebates (skatterabat) for homes acquired before 1 January 2024, pensioner tax deferral (indefrysning / tillægslån), or partial-year ownership proration.",
      "Does not cover commercial/agricultural properties, cooperative housing (andelsboliger), or one-time deed/mortgage registration duties (tinglysningsafgift)."
    ],
    "assumptions": [
      "All DKK amounts are computed in exact integer øre (1 DKK = 100 øre) with HALF_UP rounding to 2 decimal places.",
      "Both ejendomsværdiskat and grundskyld apply the statutory 20% caution principle (80% taxable base) on the public property and land valuations."
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "ruleSets": [
    {
      "id": "dk-bolig-skat-2026",
      "from": "2026-01-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "dk2026"
    }
  ],
  "format": {
    "currency": "DKK",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "propertyValDkk",
      "type": "money",
      "min": "0",
      "max": "50000000000",
      "default": "4000000.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "landValDkk",
      "type": "money",
      "min": "0",
      "max": "50000000000",
      "default": "1500000.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "municipalPromille",
      "type": "decimal",
      "scale": 2,
      "min": "0",
      "max": "3000",
      "default": "7.4",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    }
  ],
  "params": {
    "dk2026": {
      "zero": "0",
      "one": "1",
      "twelve": "12",
      "eighty": "80",
      "hundred": "100",
      "evLowRateTenThousandths": "51",
      "evHighRateTenThousandths": "140",
      "tenThousand": "10000",
      "hundredThousand": "100000",
      "progressionLimitOre": "900700000"
    }
  },
  "nodes": [
    {
      "id": "guardProperty",
      "op": "round.clamp",
      "args": [
        "$in.propertyValDkk"
      ],
      "hardMin": "0",
      "hardMax": "50000000000",
      "errorField": "propertyValDkk"
    },
    {
      "id": "guardLand",
      "op": "round.clamp",
      "args": [
        "$in.landValDkk"
      ],
      "hardMin": "0",
      "hardMax": "50000000000",
      "errorField": "landValDkk"
    },
    {
      "id": "guardPromille",
      "op": "round.clamp",
      "args": [
        "$in.municipalPromille"
      ],
      "hardMin": "0",
      "hardMax": "3000",
      "errorField": "municipalPromille"
    },
    {
      "id": "zeroVal",
      "op": "math.add",
      "args": [
        "$p.zero",
        "$p.zero"
      ]
    },
    {
      "id": "taxablePropertyBaseDkk",
      "op": "math.mulDivRound",
      "args": [
        "$in.propertyValDkk",
        "$p.eighty",
        "$p.hundred"
      ],
      "requires": [
        "$n.guardProperty"
      ]
    },
    {
      "id": "taxableLandBaseDkk",
      "op": "math.mulDivRound",
      "args": [
        "$in.landValDkk",
        "$p.eighty",
        "$p.hundred"
      ],
      "requires": [
        "$n.guardLand"
      ]
    },
    {
      "id": "aboveProgressionLimit",
      "op": "logic.gt",
      "args": [
        "$n.taxablePropertyBaseDkk",
        "$p.progressionLimitOre"
      ]
    },
    {
      "id": "evTier1BaseRaw",
      "op": "logic.if",
      "args": [
        "$n.aboveProgressionLimit",
        "$p.progressionLimitOre",
        "$n.taxablePropertyBaseDkk"
      ]
    },
    {
      "id": "evTier1BaseDkk",
      "op": "math.add",
      "args": [
        "$n.evTier1BaseRaw",
        "$p.zero"
      ]
    },
    {
      "id": "evTier2ExcessRaw",
      "op": "math.sub",
      "args": [
        "$n.taxablePropertyBaseDkk",
        "$p.progressionLimitOre"
      ]
    },
    {
      "id": "evTier2BaseDkk",
      "op": "logic.if",
      "args": [
        "$n.aboveProgressionLimit",
        "$n.evTier2ExcessRaw",
        "$n.zeroVal"
      ]
    },
    {
      "id": "evTier1TaxDkk",
      "op": "math.mulDivRound",
      "args": [
        "$n.evTier1BaseDkk",
        "$p.evLowRateTenThousandths",
        "$p.tenThousand"
      ]
    },
    {
      "id": "evTier2TaxDkk",
      "op": "math.mulDivRound",
      "args": [
        "$n.evTier2BaseDkk",
        "$p.evHighRateTenThousandths",
        "$p.tenThousand"
      ]
    },
    {
      "id": "evTaxDkk",
      "op": "math.add",
      "args": [
        "$n.evTier1TaxDkk",
        "$n.evTier2TaxDkk"
      ]
    },
    {
      "id": "gsTaxDkk",
      "op": "math.mulDivRound",
      "args": [
        "$n.taxableLandBaseDkk",
        "$in.municipalPromille",
        "$p.hundredThousand"
      ],
      "requires": [
        "$n.guardPromille"
      ]
    },
    {
      "id": "totalHousingTaxDkk",
      "op": "math.add",
      "args": [
        "$n.evTaxDkk",
        "$n.gsTaxDkk"
      ]
    },
    {
      "id": "monthlyHousingTaxDkk",
      "op": "math.mulDivRound",
      "args": [
        "$n.totalHousingTaxDkk",
        "$p.one",
        "$p.twelve"
      ]
    },
    {
      "id": "hasPropertyVal",
      "op": "logic.gt",
      "args": [
        "$in.propertyValDkk",
        "$p.zero"
      ],
      "requires": [
        "$n.guardProperty"
      ]
    },
    {
      "id": "safePropertyVal",
      "op": "logic.if",
      "args": [
        "$n.hasPropertyVal",
        "$in.propertyValDkk",
        "$p.one"
      ]
    },
    {
      "id": "effectiveTaxBpsRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.totalHousingTaxDkk",
        "$p.tenThousand",
        "$n.safePropertyVal"
      ]
    },
    {
      "id": "effectiveTaxBps",
      "op": "logic.if",
      "args": [
        "$n.hasPropertyVal",
        "$n.effectiveTaxBpsRaw",
        "$n.zeroVal"
      ]
    }
  ],
  "outputs": [
    {
      "id": "taxablePropertyBaseDkk",
      "ref": "$n.taxablePropertyBaseDkk",
      "type": "money",
      "primary": false
    },
    {
      "id": "taxableLandBaseDkk",
      "ref": "$n.taxableLandBaseDkk",
      "type": "money",
      "primary": false
    },
    {
      "id": "evTier1BaseDkk",
      "ref": "$n.evTier1BaseDkk",
      "type": "money",
      "primary": false
    },
    {
      "id": "evTier2BaseDkk",
      "ref": "$n.evTier2BaseDkk",
      "type": "money",
      "primary": false
    },
    {
      "id": "evTier1TaxDkk",
      "ref": "$n.evTier1TaxDkk",
      "type": "money",
      "primary": false
    },
    {
      "id": "evTier2TaxDkk",
      "ref": "$n.evTier2TaxDkk",
      "type": "money",
      "primary": false
    },
    {
      "id": "evTaxDkk",
      "ref": "$n.evTaxDkk",
      "type": "money",
      "primary": false
    },
    {
      "id": "gsTaxDkk",
      "ref": "$n.gsTaxDkk",
      "type": "money",
      "primary": false
    },
    {
      "id": "totalHousingTaxDkk",
      "ref": "$n.totalHousingTaxDkk",
      "type": "money",
      "primary": true
    },
    {
      "id": "monthlyHousingTaxDkk",
      "ref": "$n.monthlyHousingTaxDkk",
      "type": "money",
      "primary": false
    },
    {
      "id": "effectiveTaxBps",
      "ref": "$n.effectiveTaxBps",
      "type": "integer",
      "primary": false
    },
    {
      "id": "aboveProgressionLimit",
      "ref": "$n.aboveProgressionLimit",
      "type": "boolean",
      "primary": false
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "kpi"
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ]
  },
  "oracles": {
    "file": "tools/oracles/index.json"
  },
  "acceptance": {
    "desktopMaxWidth": 1280,
    "mobileMinWidth": 360,
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ]
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
