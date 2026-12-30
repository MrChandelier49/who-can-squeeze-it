# Who can squeeze it?

Many medical devices only work if you squeeze a handle hard enough. This website shows what share of adults couldn't manage a given squeeze, so a design team can catch the problem early. It is made for bioengineering students first.

It is an early design check. It does not show that a device is safe, comfortable or approved.

## Use it

Visit https://mrchandelier49.github.io/who-can-squeeze-it/, or open `index.html` in a browser. There is nothing to install.

On the **Check a force** page:

1. Enter the squeeze force the device needs.
2. Choose the ages of the people who will use it.
3. Read the share of women and men who would be left out.
4. Try more leverage, or a lower effort, and watch the share change.

## Design a handle

The **Design a handle** page compares handle prototypes, drawn as 3D holograms: a plain lever, a long lever, a ratchet, a two-handed handle and a powered one. You can change each one, copy it or add more.

1. Describe the people: sex, age, hand condition, muscle strength, hand length, how wide the hand opens, gloves and wrist angle. Or switch to one person and set their grip.
2. Describe the job: force, hand travel and how often it is used.
3. Pick a prototype and change its leverage, width, squeezes and more. **Fit it to these people** searches for the settings that leave out the fewest people.

The holograms are drawn to size from the prototype's settings, with 10 mm floor squares:

- Drag to spin. Scroll, pinch or use the buttons to zoom. Hold Shift and drag to slide.
- With the hologram selected, the arrow keys turn it, `+` and `-` zoom, and `0` resets the view.
- **Squeeze** plays one full use. The slider holds the handle at any point.
- Jaw shapes, the gear and the motor are only there to show the idea. If the browser can't draw 3D, a flat drawing takes their place.

### How the estimate works

`grip needed = squeeze force / (width x glove x wrist x pace x strength)`

| Part | Rule | Source |
| --- | --- | --- |
| Leverage | Twice the leverage needs half the force and twice the hand travel, so the handle opens wider. No friction. | Lever law |
| Width | Best at 50 to 60 mm depending on hand length. About 94% of best grip 12 mm wider, 84% at 22 mm and 56% at 57 mm. | Curve drawn by us through [Oh and Radwin](https://www.ergo.wisc.edu/wp-content/uploads/sites/673/2020/04/Oh-and-Radwin-1993.pdf), [a grip span study](https://www.longdom.org/open-access/optimal-handle-grip-span-for-maximum-hand-grip-strength-and-accurate-grip-control-strength-exertion-according-to-individ-14364.html) and a stapler result in [this review](https://pmc.ncbi.nlm.nih.gov/articles/PMC10462557/) |
| Two hands | 1.61 times one hand at 38 mm, falling as the handle widens | [19 young women](https://www.sciencedirect.com/science/article/abs/pii/S0169814198001061) |
| Pace | Acceptable share of strength = 1 - (share of time spent squeezing) ^ 0.24, with 2 seconds a squeeze | [Potvin equation](https://ergoweb.com/an-equation-to-predict-maximum-acceptable-efforts-for-repetitive-tasks/) |
| Hand arthritis | 33% of usual grip | [Small study of women](https://pmc.ncbi.nlm.nih.gov/articles/PMC4060090/) |
| Weaker hand after a stroke | 18% of usual grip | [Study](https://pmc.ncbi.nlm.nih.gov/articles/PMC3299934/) |
| Gloves | 89% (light) or 50% (heavy), the two ends of the measured range | [Five work gloves](https://pmc.ncbi.nlm.nih.gov/articles/PMC5750924/) |
| Bent wrist | 71% | [Middle of the measured range](https://mayoclinic.elsevierpure.com/en/publications/the-relationship-between-wrist-position-grasp-size-and-grip-stren) |
| Handle checks | 51 mm closed, 89 mm open, 100 mm long, 1.4 kg | [NIOSH](https://www.cdc.gov/niosh/docs/2004-164/pdfs/2004-164.pdf) and [CCOHS](https://www.ccohs.ca/oshanswers/ergonomics/handtools/tooldesign.html) |

These losses come from different small studies, and multiplying them together has not been tested. Use the results to compare ideas, then test with real people.

## Where the numbers come from

- Grip strength: [NHANES 2011-2014](https://wwwn.cdc.gov/Nchs/Data/Nhanes/Public/2013/DataFiles/MGX_H.htm), a US public health survey. The page uses each adult's strongest single squeeze from either hand, weighted to match the US population.
- Stapler force and suggested limit: [a study of 220 surgeons](https://www.sciencedirect.com/science/article/pii/S277250142500017X).

People who could not hold the grip meter were not tested, so the real share left out is higher.

## Files

| File | What it does |
| --- | --- |
| `index.html` and `home.js` | Home page |
| `check.html` and `check.js` | Force check and charts |
| `limits.html` | What makes a handle hard to use |
| `design.html` and `designer.js` | The prototype designer's controls |
| `science.html` and `science.js` | Muscle, tendons and levers |
| `sources.html` | Sources and limits |
| `style.css` | The look of every page |
| `shared.js` | The force and unit the pages share, kept in the browser |
| `holo.js` | The hologram viewer |
| `model.js` | The calculations for the first chart |
| `design.js` | The calculations for the prototypes |
| `data.js` | Grip strength figures, made by `tools/make_data.py` |
| `vendor/three.min.js` | [three.js](https://threejs.org) 0.149.0, the 3D library, under the MIT license |
| `test/` | Checks, run with `node --test test/*.test.js` |

To rebuild `data.js`, download the four NHANES files named in `tools/make_data.py` into a folder and run `python3 tools/make_data.py FOLDER` (needs pandas).
