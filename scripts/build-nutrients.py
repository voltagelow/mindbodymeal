"""Builds src/lib/nutrition/ingredientNutrients.ts from USDA FoodData Central (SR Legacy, April 2018).

USDA data is public domain. Download "SR Legacy" (CSV) from https://fdc.nal.usda.gov/download-datasets
and unzip it, then run:

    python3 -I scripts/build-nutrients.py path/to/FoodData_Central_sr_legacy_food_csv_2018-04 > src/lib/nutrition/ingredientNutrients.ts

Rules:
- A value USDA doesn't give stays missing. It is never filled in as 0.
- "exact" means the USDA food is the same food. "similar" means a close food stands in, and the app says so.
- An ingredient with no good match is "missing": the app counts it as unmeasured.
"""
import csv
import json
import sys

# Ingredient id in src/lib/meals.ts -> (USDA fdc_id or None, match, note)
MAP = {
    "rice": (169756, "exact", ""),
    "atta": (168893, "exact", ""),
    "jowar": (168943, "exact", ""),
    "bajra": (172023, "similar", "USDA millet flour is from proso millet, not pearl millet."),
    "ragi": (None, "missing", "Finger millet isn't in the USDA data."),
    "besan": (174288, "exact", ""),
    "rava": (168933, "exact", ""),
    "poha": (None, "missing", "Flattened rice isn't in the USDA data."),
    "oats": (169705, "exact", ""),
    "bread": (172688, "similar", "US whole-wheat bread. Indian brown bread recipes vary."),
    "daliya": (170688, "similar", "Bulgur is cracked wheat that was cooked before drying."),
    "murmura": (None, "missing", "Plain puffed rice isn't in the USDA data."),
    "urad": (174259, "exact", ""),
    "toor": (172436, "exact", ""),
    "moong": (174256, "exact", ""),
    "masoor": (174284, "exact", ""),
    "chana_dal": (173756, "similar", "Values for white chickpeas. Chana dal is split brown chickpeas."),
    "kabuli": (173756, "exact", ""),
    "rajma": (173744, "exact", ""),
    "black_chana": (173756, "similar", "Values for white chickpeas, not black chickpeas."),
    "lobia": (173758, "exact", ""),
    "sprouts": (169957, "exact", ""),
    "soya": (174275, "similar", "Defatted soy flour, which soya chunks are made from."),
    "tofu": (172475, "similar", "Firm tofu set with calcium sulfate. Calcium varies a lot by brand."),
    "paneer": (172224, "similar", "Queso blanco, a fresh cheese made the same way as paneer."),
    "curd": (171284, "exact", ""),
    "milk": (172217, "exact", ""),
    "soy_milk": (172446, "exact", "Unfortified. Fortified soy milk has more calcium and B12."),
    "oil": (171411, "similar", "Soybean oil. Other oils differ in vitamin E and K."),
    "peanut": (172430, "exact", ""),
    "almond": (170567, "exact", ""),
    "sesame": (170150, "exact", ""),
    "coconut": (170169, "exact", ""),
    "jaggery": (None, "missing", "Jaggery isn't in the USDA data."),
    "egg": (171287, "exact", ""),
    "chicken": (171052, "exact", ""),
    "mutton": (175303, "exact", ""),
    "rohu": (171952, "similar", "Common carp. Rohu is a kind of carp."),
    "prawn": (175179, "exact", ""),
    "potato": (170026, "exact", ""),
    "onion": (170000, "exact", ""),
    "garlic": (169230, "exact", ""),
    "ginger": (169231, "exact", ""),
    "carrot": (170393, "exact", ""),
    "tomato": (170457, "exact", ""),
    "spinach": (168462, "exact", ""),
    "methi": (None, "missing", "Fenugreek leaves aren't in the USDA data."),
    "gobi": (169986, "exact", ""),
    "beans": (169961, "exact", ""),
    "peas": (170419, "exact", ""),
    "capsicum": (170427, "exact", ""),
    "bhindi": (169260, "exact", ""),
    "lauki": (169232, "exact", ""),
    "baingan": (169228, "exact", ""),
    "cabbage": (169975, "exact", ""),
    "cucumber": (168409, "exact", ""),
    "pumpkin": (168448, "exact", ""),
    "mushroom": (169251, "exact", ""),
    "banana": (173944, "exact", ""),
    "avocado": (171705, "exact", ""),
    "whey": (173180, "similar", "Whey protein powder in general; brands differ."),
    "apple": (171688, "exact", ""),
    "guava": (173044, "exact", ""),
    "papaya": (169926, "exact", ""),
    "makhana": (None, "missing", "Fox nut isn't in the USDA data."),
    "sabudana": (169717, "exact", ""),
    "mustard": (170929, "exact", ""),
    "hing": (None, "missing", "Asafoetida isn't in the USDA data."),
    "tamarind": (167763, "exact", ""),
    "chilli": (170497, "exact", ""),
    "lemon": (167746, "exact", ""),
    "drumstick": (170483, "exact", ""),
    "sweet_potato": (168482, "exact", ""),
    "quinoa": (168874, "exact", ""),
    "beetroot": (169145, "exact", ""),
    "radish": (169276, "exact", ""),
    "corn": (169998, "exact", ""),
    "cheese": (173414, "similar", "Cheddar. Indian processed cheese has a little less fat."),
    "ghee": (173412, "exact", ""),
    "mango": (169910, "exact", ""),
    "orange": (169097, "exact", ""),
    "grapes": (174683, "exact", ""),
    "pomegranate": (169134, "exact", ""),
    "watermelon": (167765, "exact", ""),
    "dates": (171726, "exact", ""),
    "raisins": (168165, "exact", ""),
    "cashew": (170162, "exact", ""),
    "walnut": (170187, "exact", ""),
    "peanut_butter": (172470, "exact", ""),
    "chia": (170554, "exact", ""),
    "flax": (169414, "exact", ""),
    "pumpkin_seeds": (170556, "exact", ""),
    "mustard_greens": (169256, "exact", ""),
    "amaranth": (168385, "exact", ""),
    "broccoli": (170379, "exact", ""),
    "coriander": (169997, "exact", ""),
}

# App key -> USDA nutrient id. Units follow USDA: g, mg or µg per 100 g.
NUTRIENTS = {
    "kcal": 1008, "protein": 1003, "carbs": 1005, "fat": 1004, "fibre": 1079, "sugars": 2000, "satFat": 1258,
    "calcium": 1087, "iron": 1089, "magnesium": 1090, "potassium": 1092, "sodium": 1093, "zinc": 1095,
    "vitA": 1106, "vitC": 1162, "thiamin": 1165, "riboflavin": 1166, "niacin": 1167, "vitB6": 1175,
    "folate": 1190, "vitB12": 1178, "vitD": 1114,
}
FOOD_FOLATE, FOLIC_ACID = 1187, 1186


def main(folder: str) -> None:
    wanted = {v[0] for v in MAP.values() if v[0]}
    names = {}
    with open(f"{folder}/food.csv", newline="") as f:
        for row in csv.DictReader(f):
            if int(row["fdc_id"]) in wanted:
                names[int(row["fdc_id"])] = row["description"]
    values: dict[int, dict[int, float]] = {i: {} for i in wanted}
    with open(f"{folder}/food_nutrient.csv", newline="") as f:
        for row in csv.DictReader(f):
            fdc = int(row["fdc_id"])
            if fdc in values and row["amount"] != "":
                values[fdc][int(row["nutrient_id"])] = float(row["amount"])

    missing_ids = wanted - names.keys()
    if missing_ids:
        sys.exit(f"Not in food.csv: {sorted(missing_ids)}")

    out = {}
    for key, (fdc, match, note) in MAP.items():
        entry = {"match": match}
        if note:
            entry["note"] = note
        if fdc:
            v = values[fdc]
            per = {k: v[n] for k, n in NUTRIENTS.items() if n in v}
            # Without folic acid, dietary folate equivalents equal food folate: a fixed conversion, not a guess.
            if "folate" not in per and FOOD_FOLATE in v and v.get(FOLIC_ACID, 0) == 0:
                per["folate"] = v[FOOD_FOLATE]
            entry.update({"fdcId": fdc, "usdaName": names[fdc], "per100g": per})
        out[key] = entry

    print("// GENERATED by scripts/build-nutrients.py from USDA FoodData Central SR Legacy (April 2018). Do not edit.")
    print("// USDA data is public domain. A nutrient left out means USDA has no value for it; it is not zero.")
    print('import type { IngredientId } from "../meals.ts";')
    print('import type { FoodSource } from "./nutrients.ts";')
    print()
    print("export const INGREDIENT_SOURCES: Record<IngredientId, FoodSource> = {")
    for key, entry in out.items():
        print(f"  {key}: {json.dumps(entry, ensure_ascii=False)},")
    print("};")


if __name__ == "__main__":
    main(sys.argv[1])
