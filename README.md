# Who can squeeze it?

Many medical devices only work if you squeeze a handle hard enough. This web page shows what share of adults couldn't manage a given squeeze, so a design team can catch the problem early. It is made for bioengineering students first.

It is an early design check. It does not show that a device is safe, comfortable or approved.

## Use it

Open `index.html` in a browser. There is nothing to install.

1. Enter the squeeze force the device needs.
2. Choose the ages of the people who will use it.
3. Read the share of women and men who would be left out.
4. Try more leverage, or a lower effort, and watch the share change.

## Where the numbers come from

- Grip strength: [NHANES 2011-2014](https://wwwn.cdc.gov/Nchs/Data/Nhanes/Public/2013/DataFiles/MGX_H.htm), a US public health survey. The page uses each adult's strongest single squeeze from either hand, weighted to match the US population.
- Stapler force and suggested limit: [a study of 220 surgeons](https://www.sciencedirect.com/science/article/pii/S277250142500017X).

People who could not hold the grip meter were not tested, so the real share left out is higher.

## Files

| File | What it does |
| --- | --- |
| `index.html`, `style.css` | The page and its look |
| `app.js` | Controls and charts |
| `model.js` | The calculations |
| `data.js` | Grip strength figures, made by `tools/make_data.py` |
| `test/model.test.js` | Checks, run with `node --test test/model.test.js` |

To rebuild `data.js`, download the four NHANES files named in `tools/make_data.py` into a folder and run `python3 tools/make_data.py FOLDER` (needs pandas).
