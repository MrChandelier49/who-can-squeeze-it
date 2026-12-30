"""Turn the public NHANES grip strength files into data.js.

Usage: python3 tools/make_data.py FOLDER
FOLDER holds MGX_G.xpt, MGX_H.xpt, DEMO_G.xpt and DEMO_H.xpt from
https://wwwn.cdc.gov/Nchs/Data/Nhanes/Public/{2011,2013}/DataFiles/
"""
import json
import sys
from pathlib import Path

import pandas as pd

MAX_KG = 100
AGES = [(20, 29), (30, 39), (40, 49), (50, 59), (60, 69), (70, 79), (80, 120)]
READINGS = [f"MGXH{hand}T{turn}" for hand in (1, 2) for turn in (1, 2, 3)]


def load(folder):
    waves = []
    for letter in "GH":
        grip = pd.read_sas(folder / f"MGX_{letter}.xpt")
        people = pd.read_sas(folder / f"DEMO_{letter}.xpt")[
            ["SEQN", "RIAGENDR", "RIDAGEYR", "WTMEC2YR"]]
        waves.append(people.merge(grip, on="SEQN", how="inner", validate="1:1"))
    both = pd.concat(waves, ignore_index=True)
    # Two survey waves are combined, so each person's weight is halved.
    both["weight"] = both["WTMEC2YR"] / 2
    both["best"] = both[READINGS].max(axis=1)
    return both[both["RIDAGEYR"] >= 20]


def main(folder):
    adults = load(Path(folder))
    tested = adults[adults["best"].notna() & (adults["weight"] > 0)]
    groups = []
    for sex, code in (("women", 2), ("men", 1)):
        for low, high in AGES:
            part = tested[(tested["RIAGENDR"] == code)
                          & tested["RIDAGEYR"].between(low, high)]
            total = part["weight"].sum()
            below = [round(float(part.loc[part["best"] < kg, "weight"].sum() / total), 5)
                     for kg in range(MAX_KG + 1)]
            groups.append({"sex": sex, "from": low, "to": high, "people": len(part),
                           "weight": round(float(total)), "below": below})
    out = {"adults": len(adults), "tested": len(tested), "groups": groups}
    text = json.dumps(out, separators=(",", ":"))
    target = Path(__file__).resolve().parent.parent / "data.js"
    target.write_text(
        "// Made by tools/make_data.py from NHANES 2011-2014. Do not edit by hand.\n"
        f"globalThis.GRIP={text};\n", encoding="utf-8")
    print({k: out[k] for k in ("adults", "tested")})
    for g in groups:
        print(g["sex"], g["from"], g["people"], "below 20/30/42 kg:",
              g["below"][20], g["below"][30], g["below"][42])


if __name__ == "__main__":
    main(sys.argv[1])
