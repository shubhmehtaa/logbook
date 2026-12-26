// Logbook: your program, default settings and the sources the app cites.
// This file is public once hosted, so keep names, weights and gym names out of it.

// [name, main muscle, second muscle, flags]  flags: uni = one arm at a time, bw = bodyweight + added weight, small = 5-8 reps with earned jumps
const UPPER = [
  ['Pec fly', 'Chest', '', {}],
  ['Shoulder press', 'Delts', 'Triceps', {}],
  ['Low-to-high cable fly with cuff', 'Chest', 'Delts', { uni: 1 }],
  ['Lat pulldown', 'Back', 'Biceps', {}],
  ['Weighted neutral-grip pull-ups', 'Back', 'Biceps', { bw: 1 }],
  ['Upper back rows', 'Back', 'Biceps', {}],
  ['Cable lateral raises', 'Delts', '', { uni: 1, small: 1 }],
  ['Recline curls', 'Biceps', '', {}],
  ['Tricep pushdown', 'Triceps', '', { uni: 1 }],
  ['Supinations', 'Forearms', '', { uni: 1, small: 1 }],
  ['Reverse curls with cuff', 'Forearms', 'Biceps', { uni: 1, small: 1 }]
];
const LOWER = [
  ['Cable ab crunches', 'Abs', '', {}],
  ['Leg extension', 'Quads', '', {}],
  ['Hamstring curls', 'Hamstrings', '', {}],
  ['Calf raises', 'Calves', '', {}],
  ['Adductor machine', 'Adductors', '', {}]
];
const MUSCLES = ['Chest', 'Back', 'Delts', 'Biceps', 'Triceps', 'Forearms', 'Abs', 'Quads', 'Hamstrings', 'Glutes', 'Calves', 'Adductors'];

function defaults() {
  const c = {
    v: 2, updatedAt: 0, gym: 'g1', gyms: [{ id: 'g1', name: '', lockers: false }],
    split: ['upper', 'lower'], days: { upper: [], lower: [] }, ex: {}, mach: {},
    settings: { repMin: 4, repMax: 7, sets: 2, rpeMax: 9, restSec: 180, units: 'lbs', awake: true, perWeek: null },
    profile: { bw0: null, age: null, cm: null, sex: '' }, supps: []
  };
  const add = (day, list, p) => list.forEach(([name, m1, m2, f], i) => {
    const id = p + i, mid = 'm_' + id + '_g1';
    c.ex[id] = { id, name, uni: !!f.uni, bw: !!f.bw, m1, m2, repMin: f.small ? 5 : null, repMax: f.small ? 8 : null, sets: null, earn: !!f.small, mach: [mid] };
    c.mach[mid] = { id: mid, ex: id, gym: 'g1', name: '', unit: 'lbs', step: null, notes: '', uni: null };
    c.days[day].push(id);
  });
  add('upper', UPPER, 'u'); add('lower', LOWER, 'l');
  return c;
}

// Sources. Each abstract was read (PubMed, or the publisher's record) before its finding was written here.
// k = kind, d = design, t = title, c = citation, f = finding, a = what the app does with it, q = limits.
const REFS = {
  plotkin: { k: 'trial', d: 'Randomized trial · 8 weeks · 43 trained lifters', t: 'Adding reps is a workable alternative to adding weight', c: 'Plotkin et al., 2022 · PeerJ 10:e14142', u: 'https://doi.org/10.7717/peerj.14142',
    f: 'One group added weight at fixed reps, the other added reps at a fixed weight. Most muscle and strength results were close. Rectus femoris growth leaned toward adding reps, and max strength leaned toward adding weight, but both leans were uncertain.',
    a: 'You build reps at one weight first, and add weight once every set reaches the top of your range.', q: 'One 8-week, lower-body study. It didn’t test this exact rule.' },
  robinson: { k: 'meta', d: 'Exploratory meta-regressions', t: 'Close to failure matters more for size than strength', c: 'Robinson et al., 2024 · Sports Medicine 54(9):2209–2231', u: 'https://doi.org/10.1007/s40279-024-02069-2',
    f: 'Muscle growth improved as sets ended closer to failure. Strength gains were similar across a wide range of reps left.',
    a: 'Sets should be hard, around RPE 8 to 9.', q: 'Reps left were estimated from study descriptions, so the exact relationship is unclear.' },
  refalo: { k: 'meta', d: 'Systematic review with meta-analysis · 15 studies', t: 'Going all the way to failure adds little', c: 'Refalo et al., 2023 · Sports Medicine 53(3):649–665', u: 'https://doi.org/10.1007/s40279-022-01784-y',
    f: 'Training to any kind of set failure had a trivial edge for growth. For true muscular failure alone, there was no evidence that it beat stopping short.',
    a: 'RPE 9 (about one rep left) counts fully toward progress.', q: 'Studies defined failure differently.' },
  halperin: { k: 'meta', d: 'Scoping review and exploratory meta-analysis · 12 studies, 414 people', t: 'People misjudge reps left by about one', c: 'Halperin et al., 2022 · Sports Medicine 52(2):377–390', u: 'https://doi.org/10.1007/s40279-021-01559-x',
    f: 'On average people had about one more rep left than they guessed. Guesses were slightly better near failure and in sets of 12 reps or fewer.',
    a: 'RPE is only a check on the reps rule, never the main signal.', q: 'Results varied a lot between studies.' },
  pelland: { k: 'meta', d: 'Meta-regressions · 67 studies, 2,058 people', t: 'More weekly sets, more growth, with diminishing returns', c: 'Pelland et al., 2026 · Sports Medicine 56(2):481–505', u: 'https://doi.org/10.1007/s40279-025-02344-w',
    f: 'Size and strength both rose with weekly sets, and each extra set added less, especially for strength.',
    a: 'Adding a set is one option when a lift stalls.', q: 'Average trends, not tested as a fix for a stall.' },
  kassiano22: { k: 'review', d: 'Systematic review · 8 studies, 241 young men', t: 'Some planned variety may help; constant swapping may hurt', c: 'Kassiano et al., 2022 · J Strength Cond Res 36(6):1753–1762', u: 'https://doi.org/10.1519/JSC.0000000000004258',
    f: 'Some planned exercise variation seemed to help growth in specific regions and strength. Excessive, random variation may hold gains back.',
    a: 'Swapping one stalled exercise is an option. Rotating everything isn’t.', q: 'Few studies, all in young men.' },
  singer: { k: 'meta', d: 'Bayesian meta-analysis · 9 randomized studies', t: 'Rest over 60 s may help growth a little; no clear gain past 90 s', c: 'Singer et al., 2024 · Front Sports Act Living 6:1429789', u: 'https://doi.org/10.3389/fspor.2024.1429789',
    f: 'Results suggested a small growth benefit from resting more than 60 seconds. No appreciable difference was detected beyond 90 seconds.',
    a: 'Your 3:00 timer is fine. You could go shorter for growth if you’re short on time.', q: 'The estimates overlapped a lot. This looked at muscle size, not strength.' },
  reynolds: { k: 'valid', d: 'Validation against tested maxes · 70 adults', t: 'Max estimates work best from low-rep sets', c: 'Reynolds et al., 2006 · J Strength Cond Res 20(3):584–592', u: 'https://doi.org/10.1519/R-15304.1',
    f: 'On barbell bench press and leg press, 5-rep sets predicted a true max best. The authors advise using no more than 10 reps.',
    a: 'Any estimate that relies on more than 10 reps is marked rough.', q: 'Two lifts only, not small isolation exercises.' },
  mayhew: { k: 'valid', d: 'Validation against tested maxes · 103 young women', t: 'Max estimates were better under 10 reps', c: 'Mayhew et al., 2008 · J Strength Cond Res 22(5):1570–1577', u: 'https://doi.org/10.1519/JSC.0b013e31817b02ad',
    f: 'Bench press prediction equations were more accurate when fewer than 10 reps were done.',
    a: 'Same as above.', q: 'Bench press only.' },
  nuzzo: { k: 'meta', d: 'Meta-regression · 269 studies, 7,289 people', t: 'Reps and weight follow a curve that differs by exercise', c: 'Nuzzo et al., 2024 · Sports Medicine 54(2):303–321', u: 'https://doi.org/10.1007/s40279-023-01937-7',
    f: 'Reps possible fell along a curve as weight rose, and leg press allowed more reps than bench press at the same percent of max.',
    a: 'The earned-jump target is a rough guide, not a precise number.', q: 'Mostly bench press and leg press. Other exercises need more data.' },
  epley: { k: 'note', d: 'A formula, not a study', t: 'The formula behind estimates', c: 'Epley formula: max = weight × (1 + reps ÷ 30)', u: '',
    f: 'A common rule of thumb for turning a set into an estimated max. It treats reps and weight as a straight-line trade.',
    a: 'Used for estimated-max PRs, stall checks and earned jumps.', q: 'Least trustworthy above 10 reps.' },
  bazvalle: { k: 'meta', d: 'Systematic review with meta-analysis · 7 studies', t: '12–20 weekly sets suits most trained lifters', c: 'Baz-Valle et al., 2022 · J Human Kinetics 81:199–210', u: 'https://doi.org/10.2478/hukin-2022-0017',
    f: 'In young trained men, more than 20 weekly sets didn’t beat 12–20 for quads or biceps, but did for triceps. The authors suggest 12–20 sets per muscle as a standard.', a: 'The reference point under your weekly bars.', q: 'Few studies, all in trained people aged 18 to 35.' },
  remmert: { k: 'meta', d: 'Systematic review with meta-regressions', t: 'Extra sets in one workout fade out', c: 'Remmert et al., 2026 · Sports Medicine', u: 'https://doi.org/10.1007/s40279-026-02590-6',
    f: 'More sets per workout helped with diminishing returns. An added benefit stopped being clearly detectable at about 11 sets per muscle for size (helper sets counted as half) and about 2 direct sets for strength.', a: 'Flags any muscle planned above 11 sets in one workout.', q: 'Not an upper limit. The authors say to read these points cautiously, because few studies used very high volumes.' },
  varovic: { k: 'meta', d: 'Systematic review with Bayesian meta-analysis · 12 studies', t: 'Training at a longer stretch made little difference overall', c: 'Varovic et al., 2025 · Int J Sports Med 46(14):1027–1036', u: 'https://doi.org/10.1055/a-2615-4935',
    f: 'Longer and shorter muscle lengths gave similar growth. Differences were trivial, with a slight lean toward longer lengths near the far end of the muscle.', a: 'Why the guide doesn’t tell you to chase the stretch.', q: 'Young adults. The lengths compared were often not very different.' },
  gschneidner: { k: 'trial', d: 'Randomized trial, grouped by site · 12 weeks · 297 people at 15 sites', t: 'Full reps and stretched partials came out about the same', c: 'Gschneidner et al., 2025 · J Sports Sci 43(23):2963–2976', u: 'https://doi.org/10.1080/02640414.2025.2567805',
    f: 'Estimated arm and thigh muscle area changed about equally with full reps or partial reps in the stretched half.', a: 'Full reps are the default in the guide.', q: 'The gap was small, but it missed the study’s own strict cut-off for proving the two are equal. Muscle area was estimated.' },
  wolf23: { k: 'meta', d: 'Systematic review and meta-analysis', t: 'Full vs partial range: overall about even', c: 'Wolf et al., 2023 · Int J Strength Cond 3(1)', u: 'https://doi.org/10.47206/ijsc.v3i1.182',
    f: 'Full range had a trivial edge across all outcomes. Partials in the stretched position might build more muscle than full reps, but that result was uncertain and could be no difference.', a: 'Full reps are the default in the guide.', q: 'The stretched-partial result comes from an exploratory subgroup.' },
  wolf25: { k: 'trial', d: 'Randomized within-person trial · 8 weeks · 30 trained lifters', t: 'Stretched partials matched full reps in trained lifters', c: 'Wolf et al., 2025 · PeerJ 13:e18904', u: 'https://doi.org/10.7717/peerj.18904',
    f: 'Arm growth and lat pulldown reps improved similarly with either style.', a: 'Pulldown card.', q: 'It measured arm muscles, not the back.' },
  larsenlat: { k: 'trial', d: 'Randomized within-person trial · 8 weeks · 24 trained lifters', t: 'Cable and dumbbell lateral raises grew the side delts the same', c: 'Larsen et al., 2025 · Front Physiol 16:1611468', u: 'https://doi.org/10.3389/fphys.2025.1611468',
    f: 'Side-delt thickness rose 3.3 to 4.6%, with no meaningful difference between cables and dumbbells.', a: 'Lateral raise card.', q: 'One study.' },
  maeo23: { k: 'trial', d: 'Within-person trial, one arm each way · 12 weeks · 21 adults · MRI', t: 'Overhead triceps extensions grew more than arm-at-side', c: 'Maeo et al., 2023 · Eur J Sport Sci 23(7):1240–1250', u: 'https://doi.org/10.1080/17461391.2022.2100279',
    f: 'Whole-triceps volume rose 19.9% overhead and 13.9% with the arm at the side, even though the overhead weights were lighter.', a: 'Pushdown card.', q: 'One study, on cable extensions.' },
  maeo21: { k: 'trial', d: 'Within-person trial, one leg each way · 12 weeks · 20 adults · MRI', t: 'Seated leg curls grew the hamstrings more than lying curls', c: 'Maeo et al., 2021 · Med Sci Sports Exerc 53(4):825–837', u: 'https://doi.org/10.1249/MSS.0000000000002523',
    f: 'Whole-hamstring volume rose 14% seated and 9% lying.', a: 'Hamstring curl card.', q: 'One study.' },
  pedrosa22: { k: 'trial', d: 'Randomized trial with a control group · 45 untrained women', t: 'Leg extensions: the bent-knee half did the most', c: 'Pedrosa et al., 2022 · Eur J Sport Sci 22(8):1250–1260', u: 'https://doi.org/10.1080/17461391.2021.1927199',
    f: 'Partial reps in the bent-knee half grew some quad regions more than full reps or partials near lockout.', a: 'Leg extension card.', q: 'Untrained women. A newer trial found full reps did as well.' },
  mcmahon: { k: 'trial', d: 'Randomized trial with a control group · 8 weeks · 45 people', t: 'Leg extensions: full reps matched bent-knee partials', c: 'McMahon et al., 2026 · J Strength Cond Res 40(12):1493–1505', u: 'https://doi.org/10.1519/JSC.0000000000005561',
    f: 'Full reps and bent-knee partials grew the outer quad about the same, and each beat top-half partials at some sites.', a: 'Leg extension card.', q: 'The groups used different weights.' },
  larsenhip: { k: 'trial', d: 'Randomized within-person trial · 10 weeks · 22 untrained men', t: 'Leaning back on leg extensions grew the rectus femoris more', c: 'Larsen et al., 2025 · J Sports Sci 43(2):210–221', u: 'https://doi.org/10.1080/02640414.2024.2444713',
    f: 'A 40° hip angle (leaning back) grew the rectus femoris more than 90° (upright). The outer quad grew the same.', a: 'Leg extension card.', q: 'Untrained men only.' },
  kassiano23: { k: 'trial', d: 'Randomized trial · 8 weeks · 42 young women', t: 'Calf raises: the bottom half grew the inner calf most', c: 'Kassiano et al., 2023 · J Strength Cond Res 37(9):1746–1753', u: 'https://doi.org/10.1519/JSC.0000000000004460',
    f: 'Inner calf growth was 15.2% with bottom-half reps, 6.7% with full reps and 3.4% with top-half reps. For the outer calf, bottom-half reps beat top-half reps but not clearly full reps.', a: 'Calf raise card.', q: 'One study, on a leg-press machine.' },
  kinoshita: { k: 'trial', d: 'Within-person trial, one leg each way · 12 weeks · 14 untrained adults · MRI', t: 'Straight-knee calf raises beat bent-knee ones', c: 'Kinoshita et al., 2023 · Front Physiol 14:1272106', u: 'https://doi.org/10.3389/fphys.2023.1272106',
    f: 'The whole calf grew 5.6% standing and 2.1% seated. The two gastrocnemius heads barely grew seated, while the soleus grew about the same either way.', a: 'Calf raise card.', q: 'Small study.' },
  kobayashi: { k: 'trial', d: 'Within-person trial, one arm each way · 12 weeks · 21 untrained adults · MRI', t: 'Incline curls favor the biceps, preacher curls the muscles around it', c: 'Kobayashi et al., 2026 · J Sports Sci 44(23):3288–3301', u: 'https://doi.org/10.1080/02640414.2026.2741751',
    f: 'The biceps grew a bit more with incline curls (22.1% vs 18.9%). The brachialis and brachioradialis grew a bit more with preacher curls. Total growth didn’t differ.', a: 'Curl cards.', q: 'Untrained adults. The exercise-specific differences were small to moderate.' },
  kassiano25: { k: 'trial', d: 'Randomized trial · 8 weeks · 63 young women', t: 'Incline and preacher curls grew different ends of the arm', c: 'Kassiano et al., 2025 · Int J Sports Med 46(5):334–343', u: 'https://doi.org/10.1055/a-2517-0509',
    f: 'Incline curls grew the upper part more, and preacher curls the lower part.', a: 'Recline curl card.', q: 'Differences were about 1 mm. The MRI trial by Kobayashi didn’t see this regional split.' },
  larsencurl: { k: 'trial', d: 'Randomized within-person trial · 10 weeks · 24 untrained men finished', t: 'Pulling the arm behind you didn’t change curl growth', c: 'Larsen et al., 2026 · Front Physiol 17:1750722', u: 'https://doi.org/10.3389/fphys.2026.1750722',
    f: 'With effort, range and resistance matched, arm growth was about 7 to 9% at either shoulder angle.', a: 'Recline curl card.', q: 'Untrained men, cable curls.' },
  nunes: { k: 'trial', d: 'Trial with two groups · 10 weeks · 35 young adults', t: 'Where a curl is heaviest didn’t change growth', c: 'Nunes et al., 2020 · Int J Environ Res Public Health 17(16):5859', u: 'https://doi.org/10.3390/ijerph17165859',
    f: 'Cable preacher curls (heaviest near the top) and barbell preacher curls (heaviest near the bottom) grew the biceps 7% and 8%.', a: 'Recline curl card and “How profiles work”.', q: 'One study.' },
  pinto: { k: 'trial', d: 'Within-person trial · 12 weeks · 15 untrained men', t: 'Pec deck grew the upper and lower chest alike', c: 'Pinto et al., 2025 · J Strength Cond Res 39(5):523–530', u: 'https://doi.org/10.1519/JSC.0000000000005045',
    f: 'One set and three sets both grew the upper chest 17 to 18% and the lower chest 21%.', a: 'Pec fly card.', q: 'Small and in beginners, so it doesn’t show that one set is enough for trained lifters.' },
  chaves: { k: 'trial', d: 'Randomized trial · 8 weeks · 47 untrained men', t: 'Incline pressing grew one upper-chest spot more', c: 'Chaves et al., 2020 · Int J Exerc Sci 13(6):859–872', u: 'https://doi.org/10.70252/FDNB1158',
    f: 'Of three chest sites, one grew more with incline than with flat bench press. The other two didn’t differ.', a: 'Low-to-high fly card.', q: 'Pressing once a week, not flyes.' },
  mclaren: { k: 'meta', d: 'Meta-analysis · team-sport athletes', t: 'Minutes × effort tracks real training load', c: 'McLaren et al., 2018 · Sports Medicine 48(3):641–658', u: 'https://doi.org/10.1007/s40279-017-0830-z',
    f: 'Session load from effort ratings was consistently and positively linked to measured load, such as distance covered. How strongly depended on the type of training.', a: 'Weekly cardio load.', q: 'Team sports, not steady cardio. It doesn’t show how much load is right for you.' },
  compendium: { k: 'ref', d: 'Reference database of measured energy costs', t: 'Typical energy cost of activities', c: 'Herrmann et al., 2024 · J Sport Health Sci 13(1):6–12', u: 'https://doi.org/10.1016/j.jshs.2023.10.010',
    f: 'The 2024 Adult Compendium lists energy costs (METs) for 1,114 activities. 912 were measured and 202 estimated.', a: 'Calories: MET × 3.5 × kg ÷ 200, per minute.', q: 'Averages for adults 19 to 59, and they include what you’d burn at rest. Your number can differ a lot.' },
  milanese: { k: 'valid', d: 'Measurement study · 622 male athletes · DXA body fat', t: 'BMI over-reads muscular people', c: 'Milanese et al., 2025 · Nutrients 17(5):908', u: 'https://doi.org/10.3390/nu17050908',
    f: 'BMI called 27.5% of these athletes overweight or obese. Measured body fat put 3.9% there.', a: 'BMI is shown as background only.', q: 'Young male athletes in Italy.' },
  kabiri: { k: 'meta', d: 'Systematic review and meta-analysis · 12 studies pooled', t: 'Creatine nudges creatinine up without a clear change in filtration', c: 'Kabiri Naeini et al., 2025 · BMC Nephrology 26:622', u: 'https://doi.org/10.1186/s12882-025-04558-6',
    f: 'Creatine came with a small rise in blood creatinine and no significant change in kidney filtration rate.', a: 'Creatinine and eGFR note.', q: 'Small studies. The reported size of the rise uses a unit that looks wrong, so it isn’t quoted here.' },
  kdigo: { k: 'guide', d: 'Clinical guideline for kidney disease', t: 'Cystatin C can sharpen a kidney estimate', c: 'KDIGO 2024 CKD Guideline · Kidney Int 105(4S):S117–S314', u: 'https://doi.org/10.1016/j.kint.2023.10.018',
    f: 'For adults at risk of kidney disease, it recommends estimating filtration from creatinine, and from creatinine and cystatin C together when cystatin C is available.', a: 'A question you can bring to your doctor.', q: 'Written for clinicians.' },
  pettersson: { k: 'single', d: 'One group, no comparison group · 15 healthy men', t: 'Lifting can raise AST, ALT and CK for a week or more', c: 'Pettersson et al., 2008 · Br J Clin Pharmacol 65(2):253–259', u: 'https://doi.org/10.1111/j.1365-2125.2007.03001.x',
    f: 'After one hour of unfamiliar lifting, AST, ALT, LDH, CK and myoglobin rose and stayed up for at least 7 days. Bilirubin, GGT and ALP stayed normal.', a: 'Liver enzyme note.', q: 'The men weren’t used to lifting, so regular lifters may respond less.' },
  wang: { k: 'meta', d: 'Dose-response meta-analysis · 90 randomized trials', t: 'Omega-3 lowers triglycerides with dose', c: 'Wang et al., 2023 · J Am Heart Assoc 12(11):e029512', u: 'https://doi.org/10.1161/JAHA.123.029512',
    f: 'Triglycerides and non-HDL cholesterol fell roughly in line with the daily dose, most clearly above 2 g a day in people with high lipids or excess weight.', a: 'Fish oil note.', q: 'Averages across many groups.' },
  skulas: { k: 'trial', d: 'Randomized, placebo-controlled crossover · 26 adults', t: 'A typical fish oil dose may not move lipids', c: 'Skulas-Ray et al., 2011 · Am J Clin Nutr 93(2):243–252', u: 'https://doi.org/10.3945/ajcn.110.003871',
    f: '3.4 g a day of EPA+DHA lowered triglycerides 27%. 0.85 g a day had no effect on lipids.', a: 'Fish oil note.', q: 'Small study in people with raised triglycerides.' },
  fda: { k: 'reg', d: 'Regulator notice, US FDA', t: 'Biotin can skew some lab tests', c: 'FDA · Biotin interference with troponin lab tests', u: 'https://www.fda.gov/medical-devices/in-vitro-diagnostics/biotin-interference-troponin-lab-tests-assays-subject-biotin-interference',
    f: 'Biotin, common in supplements, can interfere with certain lab tests and give wrong results. Falsely low troponin is the main example.', a: 'Biotin note.', q: 'Depends on the dose and on the lab’s equipment.' },
  noetel: { k: 'meta', d: 'Network meta-analysis · 218 trials, 14,170 people', t: 'Exercise, including strength training, eased depression', c: 'Noetel et al., 2024 · BMJ 384:e075847', u: 'https://doi.org/10.1136/bmj-2023-075847',
    f: 'Walking or jogging, yoga and strength training all reduced depression by a moderate amount compared with control groups.', a: 'May be cited in your weekly review.', q: 'People with depression. The authors rated confidence low to very low. A correction has been published.' },
  palmer: { k: 'meta', d: 'Meta-analysis · 154 experiments, 5,717 people', t: 'Losing sleep lowers positive mood', c: 'Palmer et al., 2024 · Psychological Bulletin 150(4):440–463', u: 'https://doi.org/10.1037/bul0000410',
    f: 'Every form of sleep loss tested lowered positive mood and raised anxiety symptoms.', a: 'May be cited in your weekly review.', q: 'Short-term experiments.' }
};

// Exercise guide, for the exercises above only. type = resistance profile; conf: tested = trials on this exercise,
// related = trials on similar work, theory = mechanics only. Setup cues without a source are ordinary coaching practice.
const GUIDE = {
  u0: { type: 'No clear winner', conf: 'related', best: 'Use the full range you can control', why: 'Pec deck training grew the upper and lower chest about equally in beginners. No trial was found comparing resistance profiles on this exercise.', setup: 'Handles around mid-chest height, elbows slightly bent. Open until you feel a comfortable stretch, then bring your hands together.', spot: 'If it feels light with your arms wide and heavy only at the end, it’s ascending.', refs: ['pinto', 'varovic'] },
  u1: { type: 'Not tested', conf: 'theory', best: 'Lower as far as is comfortable', why: 'No growth trial was found comparing setups or profiles for machine or free-weight shoulder presses.', setup: 'Set the seat so the handles start near shoulder height. Press without shrugging or arching hard off the pad.', spot: 'Most presses feel hardest near the bottom and easier near lockout.', refs: [] },
  u2: { type: 'Not tested', conf: 'related', best: 'An upward path makes sense for the upper chest', why: 'In one trial, incline pressing grew one upper-chest site more than flat pressing. That was pressing, not flyes, so this is a stretch from similar work.', setup: 'Pulley low, cuff on, arm starting low and slightly behind you. Sweep up and across to about chin height.', spot: 'A cable is heaviest where it makes a right angle with your arm. Step forward or back to move that point.', refs: ['chaves'] },
  u3: { type: 'No clear winner', conf: 'related', best: 'Full reps, with a stretch at the top', why: 'Full and stretched-half pulldowns improved about equally in trained lifters, but the study measured arm size, not the back. No trial was found that measured lat growth.', setup: 'Let your arms straighten fully at the top, then drive your elbows down to your sides.', spot: 'Cable pulldowns usually feel fairly even. On lever machines, do the hold test.', refs: ['wolf25', 'gschneidner'] },
  u4: { type: 'Not tested', conf: 'theory', best: 'Same start and finish on every rep', why: 'No growth trial was found on pull-up setup. A steady range mostly matters so your numbers are comparable week to week.', setup: 'Start from straight arms, palms facing each other, and pull until your chin clears your hands.', spot: 'Your weight doesn’t change, but leverage usually makes the top feel hardest.', refs: [] },
  u5: { type: 'Not tested', conf: 'theory', best: 'Reach forward, then row', why: 'No growth trial was found comparing row setups or profiles.', setup: 'Let your shoulder blades slide forward at the start. For the upper back, row with your elbows out from your sides rather than tucked.', spot: 'If it’s light with your arms out and heavy only at the squeeze, it’s ascending.', refs: [] },
  u6: { type: 'No clear winner', conf: 'tested', best: 'Cables and dumbbells work equally well', why: 'Trained lifters grew their side delts the same with either, even though the two feel heaviest in different places.', setup: 'Raise your arm out to about shoulder height. Pick the version you can load in small steps.', spot: 'Dumbbells are heaviest near the top. A cable depends on the pulley height.', refs: ['larsenlat'] },
  u7: { type: 'No clear winner', conf: 'tested', best: 'A good pick for the biceps itself', why: 'Against preacher curls, incline curls grew the biceps a bit more and total arm size the same. Changing the shoulder angle or the profile alone made no clear difference.', setup: 'Lie back on an incline bench, arms hanging. Start from straight elbows and don’t swing.', spot: 'Dumbbells are heaviest when your forearm is level with the floor, so this is a bell.', refs: ['kobayashi', 'kassiano25', 'larsencurl', 'nunes'] },
  u8: { type: 'Position matters more', conf: 'tested', best: 'Overhead extensions grew the triceps more', why: 'The same cable extension done overhead grew the triceps 19.9%, against 13.9% with the arm at the side, as in a pushdown. If size is the goal, consider swapping.', setup: 'To try it: pulley behind you, elbow pointing up and forward, and let it bend fully. If overhead bothers your shoulder or elbow, pushdowns still work.', spot: 'A cable is heaviest where it makes a right angle with your forearm.', refs: ['maeo23'] },
  u9: { type: 'Not tested', conf: 'theory', best: 'Make sure the twist is what’s loaded', why: 'No growth trial was found on supination exercises.', setup: 'Elbow tucked and bent about 90°. Hold the weight off-center, or use a cable or strap that resists the twist, and turn from palm down to palm up.', spot: 'With an off-center weight, it’s heaviest when the handle is level with the floor.', refs: [] },
  u10: { type: 'Not tested', conf: 'related', best: 'Resting the arm in front may favor the forearm', why: 'With normal curls, preacher training grew the brachioradialis more than incline training (17.6% vs 13.5%). No trial with a palms-down grip was found.', setup: 'Palms down, wrists straight, elbows still. Lower until your arm is straight.', spot: 'A cable is heaviest where it makes a right angle with your forearm.', refs: ['kobayashi'] },
  l0: { type: 'Not tested', conf: 'theory', best: 'Curl your ribs toward your hips', why: 'No growth trial was found comparing cable crunch setups.', setup: 'Kneel, keep your hips still and round your upper back down. Come back up until your abs lengthen.', spot: 'If the stack touches down at the top, kneel farther from the machine.', refs: [] },
  l1: { type: 'Descending or flat', conf: 'tested', best: 'Don’t skip the bent-knee half; lean back if you can', why: 'Training the bent-knee half beat the lockout half, and full reps did about as well in a newer trial. Leaning back also grew the rectus femoris more, in untrained men.', setup: 'Start from as much knee bend as is comfortable. Recline the backrest, or slide forward and lean back.', spot: 'If it’s light at the bottom and heavy near lockout, it’s ascending. Control the bottom part.', refs: ['pedrosa22', 'mcmahon', 'larsenhip'] },
  l2: { type: 'Position matters more', conf: 'tested', best: 'Seated beats lying', why: 'Seated curls grew the hamstrings 14%, against 9% lying, likely because sitting stretches them at the hip.', setup: 'Use the seated machine if your gym has one, thighs held down. Start from nearly straight knees.', spot: 'Do the hold test. No trial was found comparing profiles here.', refs: ['maeo21'] },
  l3: { type: 'Descending', conf: 'tested', best: 'Straight knees, deep bottom', why: 'Standing raises grew the calf more than seated ones, and reps in the bottom half grew the inner calf more than full reps did.', setup: 'Knees straight, heels well below the platform. When you can’t finish full reps, keep going in the bottom half for a few.', spot: 'Pick a machine that’s still heavy with your heels down.', refs: ['kinoshita', 'kassiano23'] },
  l4: { type: 'Not tested', conf: 'theory', best: 'Start as wide as is comfortable', why: 'No growth trial was found on adductor machine setup or profile.', setup: 'Set the start width so you feel a mild stretch, never pain. Sit tall and squeeze in with control.', spot: 'If it only gets hard as your knees meet, it’s ascending.', refs: [] }
};

// Energy costs from the 2024 Adult Compendium (pacompendium.com): [id, label, MET]
const METS = [['walk', 'Walking, own pace', 4], ['walkb', 'Walking, brisk', 4.8], ['hike', 'Hiking, normal pace', 5.3], ['jog', 'Jogging, own pace', 7.5], ['run', 'Running, own pace', 10.5], ['bike1', 'Cycling, easy', 4.3], ['bike2', 'Cycling, moderate', 7], ['bike3', 'Cycling, vigorous', 9],
  ['ell1', 'Elliptical, moderate', 5], ['ell2', 'Elliptical, vigorous', 9], ['row1', 'Rowing machine, moderate', 5], ['row2', 'Rowing machine, vigorous', 7.5], ['stair', 'Stair climber', 9.3], ['swim1', 'Swimming laps, slow', 5.8], ['swim2', 'Swimming laps, fast', 9.8], ['rope', 'Jump rope', 11], ['hiit', 'HIIT, moderate', 7],
  ['bb', 'Basketball, game', 8], ['bbs', 'Basketball, shooting around', 5], ['flag', 'Flag football', 8], ['soc1', 'Soccer, casual', 7], ['soc2', 'Soccer, competitive', 9.5], ['ten', 'Tennis, singles', 8], ['bad', 'Badminton, social', 5.5], ['vol', 'Volleyball', 4], ['cri', 'Cricket', 4.8], ['squ', 'Squash', 7.3], ['tt', 'Table tennis', 4], ['climb', 'Climbing, moderate', 5.8], ['bag', 'Boxing, punching bag', 5.8], ['yoga', 'Yoga', 2.3]];

// Notes shown beside lab markers. need: only when a listed supplement matches.
const LAB_NOTES = [
  { keys: /creatinine|egfr|gfr/i, t: 'Muscle and creatine affect creatinine', b: 'More muscle and creatine supplements can both raise creatinine, which can make an estimated filtration rate look lower than it is. Tell whoever ordered the test that you lift, and whether you take creatine. You could ask if a cystatin C test would help.', refs: ['kabiri', 'kdigo'] },
  { keys: /^(ast|alt|sgot|sgpt|ck|cpk|ldh|ld)\b|aminotransferase|transaminase|creatine kinase|lactate dehydrogenase|myoglobin/i, t: 'Hard lifting can raise these', b: 'AST, ALT, CK and LDH also come from muscle, not only the liver or heart. Tell whoever ordered the test about recent hard training. Ask if a repeat after some rest days makes sense. Don’t assume training is the cause.', refs: ['pettersson'], log: true },
  { keys: /triglyceride|non-?hdl/i, need: /fish|omega|epa|dha/i, t: 'Fish oil and triglycerides', b: 'Omega-3 lowers triglycerides roughly in line with dose, and typical over-the-counter amounts may do little. Your label lists EPA and DHA per serving.', refs: ['wang', 'skulas'] },
  { keys: /troponin|tsh|\bt3\b|\bt4\b|thyro|testosterone|estradiol|cortisol|prolactin|ferritin|b-?12|folate|vitamin d/i, need: /multi|biotin|hair|b.?complex/i, t: 'Biotin can skew some tests', b: 'Many multivitamins and hair or nail products contain biotin, which can throw off certain lab tests. Tell the lab or your doctor before a blood draw if yours has it.', refs: ['fda'] }
];
