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

1. Describe the people: sex, age, hand condition, muscle strength, hand length, how wide the hand opens, gloves and wrist angle.
2. Describe the job: force, hand travel and how often it is used.
3. Pick a prototype and change its leverage, width, squeezes and more. **Fit it to these people** searches for the settings that leave out the fewest people.

### Who is left out, and what brings them back

For the chosen prototype, the page shows the share of each age and sex group left out. It then tries every single change to the handle, the gloves, wrist, pace, force or type of prototype, and ranks them by how many of every 100 people each one brings back. Handle changes that would open wider than the advised 89 mm are left out, unless the handle is already wider. **Try it** makes the change, and **Undo** takes it back. Hand length and opening are the same for everyone in the group.

The range shown is the share left out if the force, or the grip estimate, is 10% too high or too low. The 10% is our choice, not a measured error.

The holograms are drawn to size from the prototype's settings, with 10 mm floor squares:

- Drag to spin. Click and then scroll, pinch, or use the buttons to zoom. Hold Shift and drag to slide.
- With the hologram selected, the arrow keys turn it, `+` and `-` zoom, and `0` resets the view.
- **Squeeze** plays one full use. The slider holds the handle at any point.
- Jaw shapes, the gear and the motor are only there to show the idea. If the browser can't draw 3D, a flat drawing takes their place.

### Test it with a hand

Set up one hand: whose it is, its strength, length and opening, how far the fingers bend, its stamina, gloves and whether the other hand is free. **Test this handle** then takes four steps and stops at the first one that fails.

| Step | Passes when |
| --- | --- |
| Reach | The hand opens at least as wide as the open handle |
| Squeeze | The hand's grip at that width is at least the force needed |
| Finish | It stays strong enough, and the fingers bend far enough, until the handle is closed |
| Repeat | Each squeeze stays below the share of strength the pace allows. Above that, the result is "works, but tiring". |

**Fit it to this hand** searches for the sizes that work best for that hand.

### Print it

**Download STL file** makes a full-size model in millimetres for a 3D printer. A lever prints as two identical halves, a pin and a cap. The powered handle prints as two halves and two pegs, with a fixed trigger. Every piece lies flat. It is a model for checking size and feel. It is not strong enough to rely on, and springs, gears and motors are not included.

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
| Usual grip of a test hand | The middle value for that sex and age group | NHANES |
| Finger bend | A 173 mm hand needs 52% of a full bend to hold a 44.5 mm handle, and we assume a full fist at 10 mm, with a straight line between. Scaled by hand length. | [34 young women holding spoon handles](https://pmc.ncbi.nlm.nih.gov/articles/PMC4756747), full bend from [this review](https://pmc.ncbi.nlm.nih.gov/articles/PMC4372184) |
| Stamina | Multiplies the share of strength the pace allows | Our assumption |
| Bend, opening and stamina that come with a condition | Starting guesses, meant to be changed to match a real person | Our assumption |
| Finger proportions in the drawing | Bone lengths as a share of hand length | [This table](https://pmc.ncbi.nlm.nih.gov/articles/PMC3609902/table/T1) |
| Handle checks | 51 mm closed, 89 mm open, 100 mm long, 1.4 kg | [NIOSH](https://www.cdc.gov/niosh/docs/2004-164/pdfs/2004-164.pdf) and [CCOHS](https://www.ccohs.ca/oshanswers/ergonomics/handtools/tooldesign.html) |

These losses come from different small studies, and multiplying them together has not been tested. Use the results to compare ideas, then test with real people.

## Where the numbers come from

- Grip strength: [NHANES 2011-2014](https://wwwn.cdc.gov/Nchs/Data/Nhanes/Public/2013/DataFiles/MGX_H.htm), a US public health survey. The page uses each adult's strongest single squeeze from either hand, weighted to match the US population.
- Stapler force: 42.4 kg held near the hinge, 28.6 kg in the middle and 21.8 kg at the end of the handle, measured on [one circular stapler](https://link.springer.com/article/10.1007/s00595-013-0666-6) (checked 2026-12-31).
- Hand tool guideline (11 kg, meant to suit 95% of women): quoted in [a study of 220 surgeons](https://www.sciencedirect.com/science/article/pii/S277250142500017X). The guideline is stricter than our estimate, which counts one all-out squeeze.

People who could not hold the grip meter were not tested, so the real share left out is higher.

## Similar work

The [Sources page](https://mrchandelier49.github.io/who-can-squeeze-it/sources.html) compares our figures with other studies and credits similar tools, including Cambridge's Exclusion Calculator, HandPak and Georgia Tech's grip designer. Checked 2026-12-31.

## Files

| File | What it does |
| --- | --- |
| `index.html` and `home.js` | Home page |
| `check.html` and `check.js` | Force check and charts |
| `limits.html` | What makes a handle hard to use |
| `design.html` and `designer.js` | The prototype designer's controls |
| `science.html` and `science.js` | Muscle, tendons and levers |
| `sources.html` | Sources and limits |
| `about.html` and the resume PDF | Who made the site and how to report a mistake |
| `style.css`, `favicon.svg` | The look of every page, based on a surgical instrument catalogue printed in black and red on steel gray |
| `shared.js` | The force and unit the pages share, kept in the browser |
| `holo.js` | The hologram viewer, including the hand |
| `hand.js` | The rules for testing a handle with one hand |
| `print.js` | Turns a prototype into STL files |
| `model.js` | The calculations for the first chart |
| `design.js` | The calculations for the prototypes |
| `data.js` | Grip strength figures, made by `tools/make_data.py` |
| `vendor/three.min.js` | [three.js](https://threejs.org) 0.149.0, the 3D library, under the MIT license |
| `test/` | Checks, run with `node --test test/*.test.js` |

To rebuild `data.js`, download the four NHANES files named in `tools/make_data.py` into a folder and run `python3 tools/make_data.py FOLDER` (needs pandas).
