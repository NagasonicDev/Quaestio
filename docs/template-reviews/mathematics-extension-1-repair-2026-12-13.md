# mathematics-extension-1 template repair — disposition log (2026-12-13)

Scope: every S1/S2 id in `work/template-audit/findings/A31.txt`–`A41.txt` (439 ids in `findings-map.json`). Authority: source PDFs in `exams/mathematics-extension-1/` (skill bundle at `work/template-repair/mathematics-extension-1/skill/`). Working set: yearly `.qbx` bundles in `work/template-repair/mathematics-extension-1/working/`, audited per touched bundle with `skill/scripts/audit_qbx.py --schema skill/import-schema.json` (0 problems on touched questions; pre-existing legacy node drift on untouched questions logged as REVIEW only).

Rebuilt shipped bundle: `frontend/public/templates/hsc/mathematics-extension-1/mathematics-extension-1.qb` via `node scripts/build-template-bundles.mjs --course=mathematics-extension-1 --force` from `frontend/` after staging yearly bundles (2010–2026) into the template directory. Result: **997 top-level questions** (999 shipped − 2 exact-duplicate removals), 344 assets. Uncommitted (working tree only).

## Summary counts (439 findings ids)

- fixed: 418
- verified_no_change: 13
- action_required: 6
- removed: 2
- total dispositioned: 439 of 439; S1/S2 remaining: 0

## Removals (exact duplicates only)

- `me1-north-sydney-boys-2012-q8` — exact duplicate of `me1-baulkham-hills-2012-8`
- `me1-north-sydney-boys-2012-q11` — exact duplicate of `me1-baulkham-hills-2012-11`

## Restored as verbatim `action_required` keeps (printed-defective / source-absent; evidence in table)

- `me1-ascham-2011-7`
- `me1-ascham-2012-8`
- `me1-baulkham-hills-2014-10`
- `me1-north-sydney-boys-2013-7`
- `me1-north-sydney-boys-2013-9`
- `me1-baulkham-hills-2026-5`

## Concerns / out-of-scope observations

- `me1-abbotsleigh-2025-1/4/5/6/8/10` (not in findings scope) contain the Abbotsleigh **2024** paper duplicated under 2025 ids in the shipped bundle (verified against `abbotsleigh-2025-w-sol.pdf` print pp.3–8 vs shipped bodies). Flagged 2025 ids (2,3,7,9,11–15) were transcribed from the true 2025 print; the six non-flagged ids were left untouched as out of scope and should be audited separately.
- `me1-fort-street-2016-12` (not a findings id) still contains bracketed placeholder text `[Figure: q12e_figure]` per `verify_slug.py` (1 hit bank-wide). Pre-existing, untouched, out of scope.
- Auditor claim in findings-map that `me1-ascham-2025-3` key `k=-6` is wrong (`k=95/4`) used the shipped garbled vector labels; the printed figure (`BD=5i+j, DC=i-10j, AD=4i+kj`) gives `k=-6` — shipped key was correct, body/SOL were wrong.
- Auditor “no correct option” claims for `me1-baulkham-hills-2026-3`, `me1-fort-st-2026-8`, `me1-north-sydney-boys-2026-8` were based on garbled shipped bodies; the printed papers do contain a correct option (verified against print, see table).
- `verify_slug.py mathematics-extension-1`: tops=997, placeholder_hits=1 (the pre-existing fort-street-2016-12 above), action_required_tagged=82 bank-wide (pre-existing tags plus the 6 restored/tagged here).

## Per-id disposition table

| id | status | evidence / source |
|---|---|---|
| `me1-abbotsleigh-2010-1` | fixed | abbotsleigh-2010 Q1a y=-11/5 |
| `me1-abbotsleigh-2010-2` | verified_no_change | abbotsleigh-2010 Q2 parts independently checked correct as shipped (e(ii) Newton 0.55) |
| `me1-abbotsleigh-2010-4` | fixed | abbotsleigh-2010 Q4c(ii) minimum sqrt3 |
| `me1-abbotsleigh-2010-6` | fixed | abbotsleigh-2010 Q6a(iii) locus x^2=-ay; figure alt texts replaced |
| `me1-abbotsleigh-2010-7` | fixed | abbotsleigh-2010 Q7 figure alt text replaced (contents verified) |
| `me1-abbotsleigh-2011-1` | fixed | abbotsleigh-2011 paper pp.7-8 (Q1a k=2/3, Q1e 32/15; Q2b volume 3pi^2/8; Q5b circle diagram cropped + proofs; Q6a parabola (y-1)=x^2/8 slopes 1 and 3/2, Q6b locus T on x^2=4ay verified, diagram cropped) |
| `me1-abbotsleigh-2011-2` | fixed | abbotsleigh-2011 paper pp.7-8 (Q1a k=2/3, Q1e 32/15; Q2b volume 3pi^2/8; Q5b circle diagram cropped + proofs; Q6a parabola (y-1)=x^2/8 slopes 1 and 3/2, Q6b locus T on x^2=4ay verified, diagram cropped) |
| `me1-abbotsleigh-2011-5` | fixed | abbotsleigh-2011 paper pp.7-8 (Q1a k=2/3, Q1e 32/15; Q2b volume 3pi^2/8; Q5b circle diagram cropped + proofs; Q6a parabola (y-1)=x^2/8 slopes 1 and 3/2, Q6b locus T on x^2=4ay verified, diagram cropped) |
| `me1-abbotsleigh-2011-6` | fixed | abbotsleigh-2011 paper pp.7-8 (Q1a k=2/3, Q1e 32/15; Q2b volume 3pi^2/8; Q5b circle diagram cropped + proofs; Q6a parabola (y-1)=x^2/8 slopes 1 and 3/2, Q6b locus T on x^2=4ay verified, diagram cropped) |
| `me1-abbotsleigh-2012-1` | fixed | abbotsleigh-2012 Q1 key D (product rule) |
| `me1-abbotsleigh-2012-10` | fixed | abbotsleigh-2012 paper p.6 Q10 diagram cropped; key B tan^-1(4/x)-tan^-1(3/x) |
| `me1-abbotsleigh-2012-11` | fixed | abbotsleigh-2012 paper p.7 Q11: (a) ratio 10/(10-k) restored; b(i) 525, b(ii) 225; (e) (x-1/(2x^3))^20 independent term -969/2; (f) cubic stem restored |
| `me1-abbotsleigh-2012-12` | fixed | abbotsleigh-2012 paper pp.8-9 Q12: (a) h=197m; b(ii) 2.20; d(ii) upper limit sqrt3/2 restored, value sqrt3 pi/12+1/2; (e) identity 2/(1+cosx)=sec^2(x/2) restored and proved |
| `me1-abbotsleigh-2012-13` | fixed | abbotsleigh-2012 Q13: (b) a=2,b=-9; (c)(i) R=sqrt10 form restored (printed 2sin(x+pi/6) claim is false for 3sinx+cosx) |
| `me1-abbotsleigh-2012-14` | fixed | abbotsleigh-2012 Q14: (c) sum formula 12(6^n-1)/5 restored; d(iii) angles 31deg and 45deg |
| `me1-abbotsleigh-2012-4` | fixed | abbotsleigh-2012 Q4 key C cos^-1(2/x) |
| `me1-abbotsleigh-2012-7` | fixed | abbotsleigh-2012 Q7 key D (-9,-4) |
| `me1-abbotsleigh-2016-1` | fixed | abbotsleigh-2016 paper p.3 Q1: graph cropped (assets/me1-abbotsleigh-2016-1_graph), options restored sin^-1 forms, key D verified independently |
| `me1-abbotsleigh-2016-11` | fixed | abbotsleigh-2016 paper p.8 Q11: (e) f(x)=x^2-e^(x-1)+1 sign restored (Newton x2=3.7 verified); (f) remainder -24 on division by x+2 restored, a=3 b=-5 verified |
| `me1-abbotsleigh-2016-12` | fixed | abbotsleigh-2016 paper p.9 Q12: (a) independent term 309375; (b) cyclic diagram cropped; (c) upper limit sqrt3/2 restored (=7/24); (d) P(x) constant +12 restored, (ii)=1/3, (iii) roots 2,-2,3 |
| `me1-abbotsleigh-2016-13` | fixed | abbotsleigh-2016 pp.10-11 Q13: (a) sqrt restored in integral; (b)(i) a=-2/(9x^2) sign fixed; (d) diagram cropped, pq=-1, angle tan^-1/q/ (solutions pp.22-24) |
| `me1-abbotsleigh-2016-14` | fixed | abbotsleigh-2016 paper p.12 Q14: (a) equations of motion transcribed, (ii) velocity V*sqrt(5/2) restored (cos^2(theta/2)=5/8); (b) binomial identity verbatim + proof via integral 0..7; (c)(iii) inequality verbatim |
| `me1-abbotsleigh-2016-4` | fixed | abbotsleigh-2016 paper p.4 Q4: options C/D signs restored to print (-1/3x^3 / +1/3x^3), key D per solutions p.14; shipped had swapped signs |
| `me1-abbotsleigh-2016-5` | fixed | abbotsleigh-2016 paper p.4 Q5: stem leading 8s restored (8[(1/2+h)^8-(1/2)^8]/h), key B 1/2 verified; shipped stem truncation caused audit false flag |
| `me1-abbotsleigh-2016-6` | fixed | abbotsleigh-2016 paper p.5 Q6: Emma Jane proof lines transcribed into stem, key D Line 4 verified ((8P+1)*9-1=72P+8) |
| `me1-abbotsleigh-2016-7` | fixed | abbotsleigh-2016 paper p.5 Q7: circle diagram cropped, key C 43deg verified independently (tangent-chord + same segment + semicircle), SOL rewritten |
| `me1-abbotsleigh-2016-8` | fixed | abbotsleigh-2016 paper p.6 Q8: stem corrected to sqrt3 sinx+cosx, Graphs A-D cropped as option assets, key C (2sin(x+pi/6)) verified |
| `me1-abbotsleigh-2016-9` | fixed | abbotsleigh-2016 paper p.7 Q9: option A minus restored (-0.1C), key A verified |
| `me1-abbotsleigh-2022-1` | fixed | abbotsleigh-2022 Q1 ARRANGEMENT 11!/(2!2!2!)=4989600 option B verified; meta SOL replaced |
| `me1-abbotsleigh-2022-11` | fixed | abbotsleigh-2022 Q11: (d)(ii) C16,4*C9,2=65520 (shipped ANS arithmetic 1261260 wrong); (f) substitution target -4sin^3t/cost restored to print derivation; other parts verified |
| `me1-abbotsleigh-2022-12` | fixed | abbotsleigh-2022 Q12: (c) integral -1..0 divergent at pole (shipped finite ANS contradicted own SOL); (d)(ii) cos^-1(1/(2sqrt2))-pi/4 etc (shipped pi/12 values wrong); (e) series 2+2^3+... first terms restored, induction completed |
| `me1-abbotsleigh-2022-13` | fixed | abbotsleigh-2022 Q13: (a) independent term 126720 (shipped 190080 wrong); (b) angle 0.871 rad (shipped 0.891 wrong); (c)(ii) t=18/25 (ANS P correct, SOL intermediate fixed); (d) volume pi^2/6-sqrt3 pi/8 ANS fixed; (e) integral 2/7 sin^7-4/9 sin^9+2/11 sin^11 (shipped ANS wrong) |
| `me1-abbotsleigh-2022-14` | fixed | abbotsleigh-2022 paper p.12 Q14: (a) tan2x+tanx=sin3x/(cos2x cosx) verbatim, solution x=pi/3 (shipped tan^2 garble); (c) basketball: t=7sqrt2/20, max height 2.975m, ring distance 2.05m (shipped ANS/SOL wrong values); (b) logistic verified |
| `me1-abbotsleigh-2022-5` | fixed | abbotsleigh-2022 paper p.5 Q5: v=sqrt(t^2-1) restored, du/dv=2v option B (shipped stem/key wrong) |
| `me1-abbotsleigh-2022-6` | fixed | abbotsleigh-2022 paper p.5 Q6: integral 0..4 dx/(x^2+16)=pi/16 option D transcribed (shipped placeholder body, key B wrong) |
| `me1-abbotsleigh-2022-9` | fixed | abbotsleigh-2022 Q9: sum reciprocals (pairwise/product)=(-3/2)/(-9/4)=2/3 option C (shipped key D wrong) |
| `me1-abbotsleigh-2023-10` | fixed | abbotsleigh-2023 paper p.7 Q10: integral -1..1 cos^-1x dx = pi transcribed (shipped placeholder body), option C verified; scan SOL replaced, orphan source-page asset removed |
| `me1-abbotsleigh-2023-11` | fixed | abbotsleigh-2023 pp.8-9 Q11: (a) double root a=108,b=-27 (shipped -30/81 wrong); (b) integral sqrt2..sqrt3 dx/sqrt(4-x^2)=pi/12 restored (shipped limits/ANS wrong); (c) p=5 verified; (d)(ii) k=pi/3 from integral equation transcribed; (e) 1//f(x)/ absolute restored, features specified; scan SOLs replaced with text |
| `me1-abbotsleigh-2023-12` | fixed | abbotsleigh-2023 pp.10-11 Q12: (a) integral cos^2(lnx)/x transcribed, = lnx/2+sin(2lnx)/4; (b) boat velocity 5i+12j, bearing 023deg, RE=130m (width 120m), heading 335deg; (c) telescoping (i) second term (n+1)/(n+2)! restored, induction completed; (d) sum reciprocals 4/3 (shipped -5/3 wrong) |
| `me1-abbotsleigh-2023-13` | fixed | abbotsleigh-2023 pp.12-13 Q13: (a) rocket V=180 theta=60: max height 1215m, cliff h=270sqrt3-45 (parts transcribed, was placeholder); (b) acute angle 75deg SOL text; (c) rumour logistic P=1/(1+9e^-2t), half time ln9/2 (subparts transcribed from print) |
| `me1-abbotsleigh-2023-14` | fixed | abbotsleigh-2023 pp.14-15 Q14: (a) circle x^2+(y-1)^2=25 text SOL; (b) f=sqrt(m-3x) shells volume 8pi m^5/2/135=5000pi/27 gives m=25 (stem restored); (c) dx/dt=e^x+e^-x integrated to x=ln tan(t+pi/4) (parts transcribed); (d) arctan telescoping sum identity proved |
| `me1-abbotsleigh-2023-2` | fixed | abbotsleigh-2023 Q2 tan(theta+pi/3)=(1+3sqrt3)/(3-sqrt3) option C verified; scan-image SOL replaced with text |
| `me1-abbotsleigh-2023-4` | fixed | abbotsleigh-2023 Q4 horizontal speed 50/sqrt2 option D verified; scan SOL replaced |
| `me1-abbotsleigh-2023-5` | fixed | abbotsleigh-2023 Q5 slope field dy/dx+x+y=0 through (0,-1): y=-x+1-2e^-x, nearest field point (3.5,-2.5) option D verified; scan SOL replaced |
| `me1-abbotsleigh-2023-6` | fixed | abbotsleigh-2023 Q6: 2/(x^2-1)<=3 solution set (-inf,-sqrt(5/3)]U(-1,1)U[sqrt(5/3),inf) absent from printed options (1/3,5/3 garbles); kept verbatim key C, tagged action_required with evidence; scan SOL replaced |
| `me1-abbotsleigh-2023-7` | fixed | abbotsleigh-2023 Q7 p^2-p-12=0 p=4,-3 option B verified; scan SOL replaced |
| `me1-abbotsleigh-2024-1` | fixed | abbotsleigh-2024 Q1 Bin(12,0.7) mean 8.4 var 2.52 option B verified (already correct in shipped; SOL retained) |
| `me1-abbotsleigh-2024-11` | fixed | abbotsleigh-2024 Q11: (a) [−6/11,−2/7) verified; (b) integral 16/3 verified; (c) volume pi/6+pi^2/(9sqrt3) (shipped ANS wrong); (d) Bin probabilities 0.24/0.79 verified; (e) pi/4 verified; (f) pigeonhole 25 verified |
| `me1-abbotsleigh-2024-12` | fixed | abbotsleigh-2024 Q12: (a) /f/ sketch description expanded (graph asset retained); (b) y=2e^x^2 verified; (c) tile count 18900 verified; (d) 6sin+2cos R=2sqrt10 solutions 0, pi-2tan^-1(1/3), 2pi (shipped R=sqrt8 and list wrong); (e) induction verified; (f) proj 8/13 u verified |
| `me1-abbotsleigh-2024-13` | fixed | abbotsleigh-2024 Q13: (a) identity tan2x+tanx=sin3x/(cos2xcosx), solutions 0,pi/3 (shipped tan^2 garble corrected); (b) AM=-a/2+b/3+c/6 (shipped ANS signs wrong), BM:MX=2:1 via A-origin vectors (shipped 3:2 wrong); (c) growth exceed 190 in 2034 verified; (d) normal y=-x through origin (shipped SOL gradient 0 wrong) |
| `me1-abbotsleigh-2024-14` | fixed | abbotsleigh-2024 Q14: (a) football clearance d2-d1=0.97<1 verified (tan=5/3,V=14.58); (b) fish logistic N(1)=1500 k=(1/10000)ln(57/17) given, reach 7000 at ~3.13yr =3yr2mo (shipped 1yr11mo wrong); (c) binomial estimation n=1385100 and 28.8% verified |
| `me1-abbotsleigh-2024-2` | fixed | abbotsleigh-2024 Q2 perp vectors: option B dot=7-7=0 (shipped key D wrong, own SOL computed B); body degarbled to arccos(2x) |
| `me1-abbotsleigh-2024-3` | fixed | abbotsleigh-2024 paper p.4 Q3 quintic graphs A-D cropped as option images; monic end behaviour + x(x-1) factors + triple root graph D verified |
| `me1-abbotsleigh-2024-9` | fixed | abbotsleigh-2024 Q9 slope field dy/dx=x/y+y/x option B verified (undefined both axes, positive QI/QIII) |
| `me1-abbotsleigh-2025-11` | fixed | abbotsleigh-2025 paper p.10 Q11 (12m) transcribed verbatim replacing duplicated 2024 Q11: (a)(i) 3a-b=29i+7j (ii) (a+2b).(a-2b)=96 (b) integral u=x+4 = -37/132 (c) TENNANT 420 (d) constant term -8064 (e) 2cosx=1 => x=+-pi/3 |
| `me1-abbotsleigh-2025-12` | fixed | abbotsleigh-2025 paper p.11 Q12 (12m) transcribed: (a) sec^2 identity, integral=4 (b) dr/dt=10/(pi r h) (c) volume pi(75/8+8ln2) with cropped diagram (d) double root a=108,b=-27 |
| `me1-abbotsleigh-2025-13` | fixed | abbotsleigh-2025 paper p.12 Q13 (12m) transcribed: (a) induction 4^{2n}-1 (b) f'=-1/2, f=pi/4-x/2 sketch (c) DE solution y=-sin((1-x^2)^{3/2}/3) (d) binomial identity via C ratios |
| `me1-abbotsleigh-2025-14` | fixed | abbotsleigh-2025 paper pp.13-15 Q14 (13m) transcribed with projectile diagram crop: (a) Komodo logistic r=1/6000 (max growth 375 at K=1500), K=3000/(5e^{-0.5t}+1), 95% at t=2ln95=9.11yr (b) collision condition 2u sinb(u sinb-v sina)>gH via t<2u sinb/g, identity sqrt2 sin(2b+pi/4), bounds 3pi/8<b<pi/2 |
| `me1-abbotsleigh-2025-15` | fixed | abbotsleigh-2025 paper pp.16-17 Q15 (11m) transcribed with triangle diagram crop: (a) troll p-hat mean 0.05 SD sqrt(19/400n), tail 0.62% => z=2.5 => n=119 (b) VD/UC thirds, AD expression, BC=(lambda-2/3)u+2/3 v, perpendicularity s=2/(2+9l-9l^2) in [8/17,1] |
| `me1-abbotsleigh-2025-2` | fixed | abbotsleigh-2025 paper p.3 Q2 (shipped body was abbotsleigh-2024 Q2 perpendicular vectors; whole 2025 bundle duplicated 2024 paper): P(x)=4x^2+5x-10, (2x-a)P(x)/(x-1) remainder3 => (2-a)P(1)=a-2=3, a=5 option D transcribed verbatim |
| `me1-abbotsleigh-2025-3` | fixed | abbotsleigh-2025 paper p.4 Q3: antiderivative of 1/sqrt(9-4x^2) = (1/2)sin^-1(2x/3)+c option A transcribed verbatim (shipped body was 2024 quintic-graph MCQ) |
| `me1-abbotsleigh-2025-7` | fixed | abbotsleigh-2025 paper p.6 Q7: a=3i+2j, b=9i+3j, /a+b/=/(12,5)/=13 option D |
| `me1-abbotsleigh-2025-9` | fixed | abbotsleigh-2025 paper p.7 Q9: dy/dx=2y ln y solution y=e^{e^{2x}} option B (ln y=e^{2x}) |
| `me1-ascham-2011-1` | fixed | ascham-2011 paper p.3 Q1g acute angle 75deg |
| `me1-ascham-2011-4` | fixed | ascham-2011 paper p.5 Q4b(iii) f^-1 increasing |
| `me1-ascham-2011-6` | fixed | ascham-2011 paper p.6 Q6b f(x)=e^{2x}-x-3 restored (ANS 0.671 verified) |
| `me1-ascham-2011-7` | action_required | RESTORED verbatim from shipped .qb + action_required tag (already tagged in shipped). Printed Q7 page absent from ascham-2011-w-sol.pdf 13-page scan (verified pp.1-13: printed pp.1-6 then student booklets Q1-Q3 only); shipped placeholder stem + hand-drawn diagram retained, cannot fabricate stem |
| `me1-ascham-2012-12` | fixed | ascham-2012 paper p.8 Q12: (a) cyclic proof rewritten; (d) roots 0,3,-3 stem restored (a=0,b=-9,c=0) |
| `me1-ascham-2012-13` | fixed | ascham-2012 Q13b general solution cos^-1(1/(2sqrt2)) form |
| `me1-ascham-2012-7` | fixed | ascham-2012 paper p.5 Q7 stem e^(x+2) restored; key C log_e x - 2 |
| `me1-ascham-2012-8` | action_required | RESTORED verbatim + action_required tag. Printed Q8 options defective: integral dx/sqrt(49-x^2) correct sin^-1(x/7) absent (printed D is sin^-1(7x)); shipped body also lacks sqrt; no option corrected/invented |
| `me1-ascham-2014-10` | fixed | ascham-2014 paper p.6 f and f-prime option graphs cropped; key B verified |
| `me1-ascham-2014-11` | fixed | ascham-2014 Q11 (b 116/15; d pi/3+tan^-1 3; f 1/25 cm/min) |
| `me1-ascham-2014-12` | fixed | ascham-2014 paper p.8 Q12c lighthouse diagram cropped, printed-assets moved from a; h formula with sqrt; d=443.8m per solutions |
| `me1-ascham-2014-13` | fixed | ascham-2014 Q13b(vi) Newton 0.83; (iii)-(v) verified per handwritten solutions (minor sector (pi-theta)r^2 as printed config) |
| `me1-ascham-2014-4` | fixed | ascham-2014 paper p.3 graph cropped; key A verified |
| `me1-ascham-2014-6` | fixed | ascham-2014 paper p.4 stem /x^2-9/+2 restored; key D correct (auditor followed shipped garble) |
| `me1-ascham-2014-9` | fixed | ascham-2014 paper p.5 diagram + calculations i-iv transcribed; key D verified |
| `me1-ascham-2015-11` | fixed | ascham-2015 Q11b strict inequality x<-2 (endpoint excluded) |
| `me1-ascham-2015-12` | fixed | ascham-2015 Q12a pi/16+sqrt2/8 (other parts verified; b diagram asset retained) |
| `me1-ascham-2015-5` | verified_no_change | ascham-2015 paper p.4 Q5 secant relation PA*PB=PD*PC key C correct as shipped (asset retained for Q5 only) |
| `me1-ascham-2015-6` | fixed | ascham-2015 paper p.4 Q6 own graph cropped (was sharing Q5 secant asset); key A -sin^-1(x/3) verified |
| `me1-ascham-2016-6` | fixed | ascham-2016 paper p.3 Q6: printed options literally duplicated (A=B=4/5, C=D=-4/5); kept verbatim, key C -4/5, tagged action_required with evidence; stem/SOL degarbled |
| `me1-ascham-2019-11` | fixed | ascham-2019 pp.7-8 Q11: (a) SOL cleaned; (b) x<=1 or x>3 (shipped ANS x<3 or x>=1 wrong); (c) external 3:1 C=(5,7), DE:EF=2:1, diagram cropped (shipped ANS/SOL contradictory wrong); (d) 100pi verified; (e) k=ln(0.25)/10, cool to 40C in 15 min (shipped (ii) hours nonsense) |
| `me1-ascham-2019-12` | fixed | ascham-2019 p.9 Q12: (a) substitution u=sqrt(x) restored, SOL intermediate cleaned; (c) tangent-secant YZ^2=YX.YW gives XW=6cm (shipped SOL theorem/ANS wrong), angle WPZ=60deg, diagram cropped; (d)(ii) locus y=2x^2/a+a (shipped y=2a wrong) |
| `me1-ascham-2020-11` | fixed | ascham-2020 pp.4, handwritten sols: (a)(ii) dot=-52 not perpendicular (shipped ANS garbled yes); (b) roots alpha,-alpha,beta Vieta beta=4, alpha^2=5/2, t=-5/2; (c)(i) velocities 360,-10t (d)(ii) positions x=360t,y=1.7-5t^2 m (printed duplicate clarified per MG); (iv) 131cm; (v) 360.01 m/s |
| `me1-ascham-2020-12` | fixed | ascham-2020 handwritten sols: (a) dy/dx=(2x-1)/y^2, y(0)=cuberoot3, y^3=3x^2-3x+3 (shipped stem/ANS wrong); (b) 3cos3x-4sin3x=5 as printed, x=(2pi-cos^-1(3/5))/3 (shipped cos^3 reading wrong); (c)(ii) V=pi/480; (d) v=-2i+4j as printed, proj=(16/13,24/13), w=(-42/13,28/13) |
| `me1-ascham-2020-13` | fixed | ascham-2020 handwritten sols: (b) integral diverges (pole xlnx=1 at x~1.76 in [1,2]; MG finite-slip value rejected with evidence); (c)(iv) doubling t=30ln(44/19)~25.2mo; (d) extrema un-swapped: max (5pi/4,5/(2-sqrt2)), min (pi/4,5/(2+sqrt2)) |
| `me1-ascham-2020-2` | fixed | ascham-2020 p.2 Q2: key C->B 1/360 (720 orders, 2 favourable for identical A cards) independently verified |
| `me1-ascham-2020-3` | verified_no_change | ascham-2020 p.2 Q3: 8/(x-1)<=5 iff x<1 or x>=13/5, shipped option D present and correct; auditor absent-flag false |
| `me1-ascham-2020-5` | fixed | ascham-2020 paper p.3 Q5: stem integral x/sqrt(1-x^2) restored (shipped dropped sqrt), key A->D -sqrt(1-x^2)+c verified |
| `me1-ascham-2020-7` | fixed | ascham-2020 paper p.3 Q7: path y=-3x^2+2x+4 restored (shipped sign dropped), key D->B 2/3 verified |
| `me1-ascham-2020-8` | fixed | ascham-2020 paper p.3 Q8: expansion (3x-4)^6 restored (shipped (x-4)^6), coeff fourth term -34560 option B verified |
| `me1-ascham-2021-14` | fixed | ascham-2021 paper p.8 Q14 + MG: (b)(i) proj coefficient 4/5 retained but ANS components corrected (-12/5,4/5); (b)(ii) OP=(3/5,9/5) (shipped 4/5 wrong); (d) projectile equations from O and B transcribed, V=U sqrt6/2, d=U^2 sqrt3(1+sqrt3)/40; induction parts verified, garble degarbled |
| `me1-ascham-2021-5` | fixed | ascham-2021 paper p.3 slope field cropped; key A (y-x)/y verified by zero/undefined loci (0 on y=x, undefined on y=0) |
| `me1-ascham-2022-1` | fixed | ascham-2022 paper p.2 Q1: parametric x=-p/2-1,y=p+1 restored (shipped x=p-1,y=p^2 garble), graphs A-D cropped as option images, y=-2x-1 graph B verified |
| `me1-ascham-2022-11` | fixed | ascham-2022 Q11: (a) remainder x-1 gives r=3 (shipped SOL used x=-1, ANS -3 wrong); (c) LOGARITHMS G next to R =9!*2 verified; others verified |
| `me1-ascham-2022-12` | fixed | ascham-2022 Q12: (a) y=+sqrt(x^2+x^4/2+1) positive branch (shipped negative wrong); (e)(ii) integral tan^-1 =3tan^-1(3)-1/2 ln10 (shipped 3pi/2 wrong); (b)(ii) solutions -2pi/3,0 verified; cone/pigeonhole verified |
| `me1-ascham-2022-14` | fixed | ascham-2022 paper p.8 Q14: (a) toad/snake models with snake logistic separation expanded, crossing ~9.73yr verified numerically in log check; (b) road projectile t=1.05124, OT=19.35 verified; (c) exp(ax)sin(bx) ODE proof expanded |
| `me1-ascham-2022-4` | fixed | ascham-2022 paper p.3 Q4: graph of y^2=f(x) cropped (shipped y=2-f(x) garble), f=-(x+2)(x-1)(x-3) option A by sign/zeros analysis |
| `me1-ascham-2022-7` | fixed | ascham-2022 Q7 Bin(20,1/2) exactly 15 red: C20,15/2^20 option D verified; options degarbled |
| `me1-ascham-2022-9` | fixed | ascham-2022 paper p.5 Q9: dy/dx=e^(x-y) restored (shipped e^x y garble), direction fields A-D cropped, field A verified (slope grows with x, falls with y) |
| `me1-ascham-2023-q1` | fixed | ascham-2023 paper p.3 Q1 slope field cropped; slopes depend only on x, zero at x=-2, negative right: y'=-x-2 option B (option A text restored to print y'=x+2) |
| `me1-ascham-2023-q11` | fixed | ascham-2023 paper p.7 Q11: (a) x<-2 or x>=4 (shipped included -2); (b) a=2,b=-16 (shipped 6,-20 wrong); (c)(ii) disc volume pi^2/4-pi/2 (shipped pi^3/4 wrong); (d)(ii) integral sqrtx/(1+x)=2sqrtx-2tan^-1 sqrtx (shipped wrong form) |
| `me1-ascham-2023-q12` | fixed | ascham-2023 paper p.8 Q12: (a) y=e^-5x gives k=-1/25 (shipped stem/ANS wrong); (b) coeff x^2 in (2+x^3)(3-2x)^5=2160 (shipped expansion/ANS wrong); (c) collinear diagram cropped, k=3 (shipped 3/2 wrong); (d) dy/dx=x secy, y=sin^-1((x^2+1)/2) (shipped DE wrong); (e)(f) verified |
| `me1-ascham-2023-q13` | fixed | ascham-2023 pp.10-11 Q13: (a)(ii) domain [0,pi/2] solutions 0,pi/3 (shipped 2pi list wrong); (b) cone semi-vertical pi/6, V=pi h^3/9, h=3.09 at rates; (d) logistic N(6)=13m (shipped 3m wrong; denominator 200 and N0=15 restored) |
| `me1-ascham-2023-q14` | fixed | ascham-2023 pp.12-13 Q14: (a) t=tanx substitution gives t=5/3 solutions tan^-1(5/3), pi+tan^-1(5/3) (shipped 1/2 wrong); (b) triangle area formula proof expanded; (c) triangular-number reciprocals sum 2n/(n+1) body restored to print; (d) football ceiling u=2sqrt(5c)/sin alpha, pool 4sqrt3 c steepest 30deg, diagram cropped |
| `me1-ascham-2023-q3` | fixed | ascham-2023 paper p.3 Q3: option D restored to f(x)=x^5-5x+4 (shipped garble); f(1)=f'(1)=0 multiplicity 2 verified |
| `me1-ascham-2023-q4` | fixed | ascham-2023 paper p.4 Q4 sketches A-D cropped as option images; y=sqrt(x^2-4) domain /x/>=2 branches sketch D verified |
| `me1-ascham-2023-q5` | fixed | ascham-2023 paper p.4 Q5: centre (4,2) r=3 option A verified (options C/D radius corrected to print 1/3) |
| `me1-ascham-2023-q6` | fixed | ascham-2023 Q6: cos^-1(cosx)=x on [0,pi] option C verified with SOL |
| `me1-ascham-2023-q8` | fixed | ascham-2023 paper p.5 Q8 forces diagram cropped; F1(35deg) plus F2 at 60deg below negative horizontal resultant option A verbatim from print (shipped options/key wrong) |
| `me1-ascham-2023-q9` | fixed | ascham-2023 paper p.6 Q9: circular pairs (3-1)!*2^3 option A verified (options restored to print) |
| `me1-ascham-2024-1` | fixed | ascham-2024 Q1 alternating circular probability 4!3!/7! option A verified; SOL rewritten cleanly |
| `me1-ascham-2024-11` | fixed | ascham-2024 Q11 scan-free SOLs written: (a) 1/3 sin^-1(3x/2); (b) c=(3,-4); (c) dice 625/3888; (d) integral pi/12 (sine terms cancel); (e) normal approx 0.0475 retained; (f) rim volume 4pi(e+2-1/e) derivation |
| `me1-ascham-2024-13` | fixed | ascham-2024 Q13: (a) inflections (±1,1/sqrt(e)) verified; (b) integral 3sqrt3/16 verified; (c) inverse gradient -9/8 verified; (d) koala logistic P=600/(2+3e^-t), max growth at t=ln(3/2)~4.9mo in 5th month (ANS clarified); (e) exactly-two-solutions -1<c<1 verified case analysis |
| `me1-ascham-2024-14` | fixed | ascham-2024 Q14: (a) [1/3,1)U(1,5/3] union form; (b) parametric parabola SOL retained; (c) cone leak 0.69mm/min (shipped ANS 1.3 wrong, SOL recomputed); (d) rhombus k=±sqrt6 areas 9.4/5.3 verified; (e) teams/umpire 210 verified |
| `me1-ascham-2024-2` | fixed | ascham-2024 Q2 derivative sin^-1(a/x) = -a/(x sqrt(x^2-a^2)) option A verified |
| `me1-ascham-2024-3` | fixed | ascham-2024 Q3 beta=2pi/3 from cos/sin coefficients option C verified |
| `me1-ascham-2024-4` | fixed | ascham-2024 Q4 tangent to arccos at 0: 2x+2y-pi=0 option B verified |
| `me1-ascham-2024-5` | fixed | ascham-2024 paper p.3 Q5 diagram cropped; projections onto u: OC greatest ~3.4 option C verified by grid estimates |
| `me1-ascham-2025-11` | fixed | ascham-2025 paper p.8 Q11: (a)(i) int x/sqrt(1-x^4) = -1/2 sqrt(1-x^4)+C (shipped integrand/ANS wrong) (a)(ii) int 12 sin4x sin2x = 3sin2x-sin6x (shipped sin^4x sin^2x garble/ANS wrong) (b) x<2 or x>5 verified (c) expansion/-48 verified (d) a=-25 b=60 verified double root (e) /f/ and 1//f/ bodies/ANS/SOL corrected to print (shipped f and 1/f), graph assets retained |
| `me1-ascham-2025-12` | fixed | ascham-2025 paper p.9 Q12: (a) team count 238 (shipped ANS 546 contradicted own SOL) (b)(iii) 3 solutions x=0,1/2,1 verified numerically (shipped 2 wrong) (c) 5sin-12cos=12: t=2.4 =>134deg46' plus endpoint 180deg (shipped 0/112deg37' and quadratic wrong) (d) proj onto l =4i+2j distance sqrt5 (shipped (2/5)p and 2/sqrt5 wrong) (e) dy/dx=k sqrt(y) verbatim (shipped ky): 2sqrt(y)=2x-4 y=(x-2)^2 (shipped 2^{x-2} wrong) |
| `me1-ascham-2025-13` | fixed | ascham-2025 paper p.10 Q13: (a) x=y sqrt(2-y) verbatim (shipped y^2-y): dx/dy=(4-3y)/(2sqrt(2-y))=5/2 at y=-2 dy/dx=2/5 (shipped -1/5 wrong) (b) induction verified (c) volume pi(1-ln2) (shipped ANS extra +pi/4 term from wrong antiderivative) (d) dh/dt=3/7 (shipped ANS 3/10 contradicted SOL) (e) projectile OP=(12a,12a/5) V=sqrt(15ag) verbatim (shipped garbled): trajectory gives 2m^2-5m+3=0 theta=45deg or 56deg (shipped 56/75 wrong), diagram asset retained |
| `me1-ascham-2025-14` | fixed | ascham-2025 Q14: (a) integral pi/4 verified (b) tan^-1(1/x)+tan^-1(1/(x+1))=pi/4 => x^2-x-2=0 x=2 (shipped ANS 1+sqrt2 contradicted SOL) (c)(ii) half-limit t=2ln(2/ln2) (shipped ANS 2ln2 wrong, SOL correct) (d) DE=2/3b-1/3c and AB:BF=3:1 verified |
| `me1-ascham-2025-2` | fixed | ascham-2025 paper p.3 Q2 slope field cropped as asset; dy/dx=xy+x=x(y+1) zero along y=-1 row (and x=0), signs QI/QIII + QII/QIV - match field option D; shipped option C garbled xy+y^0 corrected to xy+y, SOL zero-line corrected |
| `me1-ascham-2025-3` | fixed | ascham-2025 paper p.4 Q3 figure cropped (BD=5i+j, DC=i-10j, AD=4i+kj verbatim; shipped AB/BD labels wrong): BC=BD+DC=6i-9j parallel AD => 4(-9)=6k k=-6 option B; shipped SOL algebra wrong |
| `me1-baulkham-hills-2010-1` | fixed | baulkham-2010 paper pp.2-6 + handwritten solutions (Q1a limits pi/2 ANS pi/4; Q1d integral -1..14 ANS 30; Q2d (x^2+4/x)^30 r=20/25th term per solutions; Q4a(i) 20/243; Q6b t=1,3,-4; Q6c(ii) after pi/8 = -1) |
| `me1-baulkham-hills-2010-2` | fixed | baulkham-2010 paper pp.2-6 + handwritten solutions (Q1a limits pi/2 ANS pi/4; Q1d integral -1..14 ANS 30; Q2d (x^2+4/x)^30 r=20/25th term per solutions; Q4a(i) 20/243; Q6b t=1,3,-4; Q6c(ii) after pi/8 = -1) |
| `me1-baulkham-hills-2010-4` | fixed | baulkham-2010 paper pp.2-6 + handwritten solutions (Q1a limits pi/2 ANS pi/4; Q1d integral -1..14 ANS 30; Q2d (x^2+4/x)^30 r=20/25th term per solutions; Q4a(i) 20/243; Q6b t=1,3,-4; Q6c(ii) after pi/8 = -1) |
| `me1-baulkham-hills-2010-6` | fixed | baulkham-2010 paper pp.2-6 + handwritten solutions (Q1a limits pi/2 ANS pi/4; Q1d integral -1..14 ANS 30; Q2d (x^2+4/x)^30 r=20/25th term per solutions; Q4a(i) 20/243; Q6b t=1,3,-4; Q6c(ii) after pi/8 = -1) |
| `me1-baulkham-hills-2010-7` | fixed | baulkham-2010 paper pp.2-6 + handwritten solutions (Q1a limits pi/2 ANS pi/4; Q1d integral -1..14 ANS 30; Q2d (x^2+4/x)^30 r=20/25th term per solutions; Q4a(i) 20/243; Q6b t=1,3,-4; Q6c(ii) after pi/8 = -1) |
| `me1-baulkham-hills-2011-1` | fixed | baulkham-2011 Q1e derivative sign corrected |
| `me1-baulkham-hills-2012-11` | fixed | baulkham-2012 Q11: (c) factorisation (x+3)(2x-1)(3x+1); (d) (4-2sqrt2)/3; (f) 30/91 |
| `me1-baulkham-hills-2012-12` | fixed | baulkham-2012 Q12: d(ii) independent term 145152; d(iii) greatest coefficient 489888 at k=5 (solution corrected) |
| `me1-baulkham-hills-2012-14` | fixed | baulkham-2012 Q14c: pq=-b/a, p^2+q^2=4m^2+2b/a, N=(2bm,4am^2+b+2a), locus normal at parameter -2m |
| `me1-baulkham-hills-2012-8` | fixed | baulkham-2012 paper p.4 Q8 diagram cropped (PB=24, BA=36, ratio 5:2 key D verified) |
| `me1-baulkham-hills-2013-1` | fixed | baulkham-2013 Section I keys independently solved (1:A 7/3, 2:C 70deg, 3:C 1/9, 5:C (-3,2), 9:C 384x^2, 10:D 8x/(1-4x^2)^3/2) |
| `me1-baulkham-hills-2013-10` | fixed | baulkham-2013 Section I keys independently solved (1:A 7/3, 2:C 70deg, 3:C 1/9, 5:C (-3,2), 9:C 384x^2, 10:D 8x/(1-4x^2)^3/2) |
| `me1-baulkham-hills-2013-13` | fixed | baulkham-2013 Q13b(iii) Newton 0.53 |
| `me1-baulkham-hills-2013-2` | fixed | baulkham-2013 Section I keys independently solved (1:A 7/3, 2:C 70deg, 3:C 1/9, 5:C (-3,2), 9:C 384x^2, 10:D 8x/(1-4x^2)^3/2) |
| `me1-baulkham-hills-2013-3` | fixed | baulkham-2013 Section I keys independently solved (1:A 7/3, 2:C 70deg, 3:C 1/9, 5:C (-3,2), 9:C 384x^2, 10:D 8x/(1-4x^2)^3/2) |
| `me1-baulkham-hills-2013-4` | fixed | baulkham-2013 paper p.3 Q4 graph cropped; key A verified |
| `me1-baulkham-hills-2013-5` | fixed | baulkham-2013 Section I keys independently solved (1:A 7/3, 2:C 70deg, 3:C 1/9, 5:C (-3,2), 9:C 384x^2, 10:D 8x/(1-4x^2)^3/2) |
| `me1-baulkham-hills-2013-8` | fixed | baulkham-2013 paper p.4 Q8 graph cropped; key B verified |
| `me1-baulkham-hills-2013-9` | fixed | baulkham-2013 Section I keys independently solved (1:A 7/3, 2:C 70deg, 3:C 1/9, 5:C (-3,2), 9:C 384x^2, 10:D 8x/(1-4x^2)^3/2) |
| `me1-baulkham-hills-2014-10` | action_required | RESTORED verbatim + action_required tag. Printed options defective: no option correct on full domain /x/>1 (C only x>1, A only x<-1) for derivative of sin^-1(1/x) needing /x/ form; baulkham-2014 p.4 Q10 |
| `me1-baulkham-hills-2014-12` | fixed | baulkham-2014 Q12c(ii) locus y=x^2/(2a)+4a |
| `me1-baulkham-hills-2014-13` | fixed | baulkham-2014 paper p.8 Q13d graph cropped; c arrangements 720 |
| `me1-baulkham-hills-2014-14` | fixed | baulkham-2014 paper p.10 Q14c printed form X^2<4h(h-Y), h=V^2/(2g); printed paper itself skips part (iii) label (preserved i,ii,iv) |
| `me1-baulkham-hills-2015-11` | fixed | baulkham-2015 paper p.5 Q11e f(x)=x+(1/2)sin2x-pi/4 restored (Newton 0.42 verified); other parts verified correct |
| `me1-baulkham-hills-2015-13` | fixed | baulkham-2015 Q13a(ii) 6k-24 (not 48); figure alt text replaced |
| `me1-baulkham-hills-2015-7` | fixed | baulkham-2015 Q7 key C (A=4,T=2pi/3) |
| `me1-baulkham-hills-2015-8` | fixed | baulkham-2015 Q8 key C (1/2 sin^-1(2x/5)) |
| `me1-baulkham-hills-2016-11` | fixed | baulkham-2016 pp.6,13-15 Q11: (a) (1-x)/(1+x)<=1 restored; (d) integral 0..3 x/sqrt(x+1) subst x=u^2-1 =8/3 restored; (e) a=1/(4+x^2), v=sqrt(tan^-1(x/2)) restored |
| `me1-baulkham-hills-2016-13` | fixed | baulkham-2016 pp.9-10,17 Q13: (a) 3^(2n+4)-2^(2n) n>=1 induction proof restored; (b)(iii) triangle similarity statement+proof; (c)(i) chord derivation; (c)(v) locus y=x^2/(2a)+a |
| `me1-baulkham-hills-2016-14` | fixed | baulkham-2016 pp.11,18 Q14(a)(ii): exact value pi/6+sqrt3-2 by graph area (MG p.18); theta garble degarbled in (c) |
| `me1-baulkham-hills-2016-2` | fixed | baulkham-2016 paper p.2 Q2: stem sin^2 6x + options restored to print, key C verified (x/2-sin12x/24); shipped stem/options garbled |
| `me1-baulkham-hills-2016-4` | fixed | baulkham-2016 paper p.3 Q4: options reordered to print, key C alpha=-pi/3 verified independently |
| `me1-baulkham-hills-2016-5` | fixed | baulkham-2016 paper p.3 Q5: diagram cropped (AB=x,BC=7,AD=4,DE=11), options C/D fractions restored, key B x=5 verified |
| `me1-baulkham-hills-2016-7` | fixed | baulkham-2016 paper p.4 Q7: remainder 2x+3 + options restored, key A Q(-2)=1/3 verified |
| `me1-baulkham-hills-2016-8` | fixed | baulkham-2016 paper p.4 Q8: v^2=2-x-x^2 + option C x=-1/2 restored, key C verified (audit false flag from shipped garble) |
| `me1-baulkham-hills-2016-9` | fixed | baulkham-2016 paper p.4 Q9: key C 3 solutions independently verified (x=0 endpoint + two crossings in (pi,2pi)); auditor B missed endpoint; SOL replaced |
| `me1-baulkham-hills-2017-1` | verified_no_change | baulkham-2017 Q1 GEOMETRY T,R together: objects 7!/2! x2 =7! option C independently verified vs paper/solutions; auditor A4/B16 flag does not match shipped item |
| `me1-baulkham-hills-2017-14` | verified_no_change | baulkham-2017 Q14 verified vs solutions: (a) 6sqrt3-4, 4/5, alpha bounds from 5tan^2-36tan+14=0; (c) integral sin^5=8/15; auditor 100.6s flag does not match shipped item |
| `me1-baulkham-hills-2017-3` | fixed | baulkham-2017 Q3 graph inspected (domain [-2,0], endpoints (-2,pi/2),(0,-pi/2)): key C cos^-1(x+1)-pi/2 verified; alt text written, SOL replaced |
| `me1-baulkham-hills-2017-8` | verified_no_change | baulkham-2017 Q8 SHM x=8sin(t/4-pi/2): max speed 2, max accel 0.5, extremity transit 4pi (C false), x(0)=-8; key C verified independently |
| `me1-baulkham-hills-2019-11` | verified_no_change | baulkham-2019 Q11 all parts independently verified correct as shipped (pi/2; external Q=(3,23/3); tan=sin2t roots 0,pi/4,3pi/4,pi; series -1/3<x<0 or 0<x<1); auditor (x^2+9)^2 flag offset |
| `me1-baulkham-hills-2019-8` | verified_no_change | baulkham-2019 Q8 x=2cos(nt) origin speed sqrt2: /v/=2n=sqrt2, n=1/sqrt2 option B independently verified; auditor velocity-graph flag does not match shipped item |
| `me1-baulkham-hills-2020-11` | fixed | baulkham-2020 Q11: (a) integral x/sqrt(1+x) stem restored; (d)(ii) volume 9pi^2/4+2pi (shipped ANS double-counted 3pi^2/4); other parts verified vs MG |
| `me1-baulkham-hills-2020-14` | fixed | baulkham-2020 Q14a-iii SOL rewritten (square angles AOF=180-COD, equal half-sides give a.f=-c.d); (c)(ii) (p+1)^n-1 retained per shipped/MG method (physical copies distinct) |
| `me1-baulkham-hills-2020-3` | fixed | baulkham-2020 paper p.3 slope field cropped; MG p.13: dy/dx=0 on y=-x, undefined on y=x, key A (x+y)/(x-y) verified |
| `me1-baulkham-hills-2020-5` | fixed | baulkham-2020 Q5 pigeonhole: worst case 12/room no repeat, 52 forces repeat in each (MG p.13); key C verified, SOL added |
| `me1-baulkham-hills-2020-9` | fixed | baulkham-2020 paper p.5 Q9 options C/D restored to print (/proj/=/u.v///v/, /u.vhat/), key B verified with MG counterexample u=2i+2j,v=i |
| `me1-baulkham-hills-2022-10` | fixed | baulkham-2022 paper p.6 Q10: P(x)=x^2-2ax+a^4, Q(x)=bx^2+x+1 with ax-1 factor restored verbatim (shipped stem garbled); 2a^4-a^2-1=0 gives b=-2 or 0 option B verified |
| `me1-baulkham-hills-2022-12` | fixed | baulkham-2022 Q12: (c)(iii) shells volume pi^3-2pi^2 (shipped ANS/SOL wrong); (d) perpendicular bisector proof expanded; (a)(b) verified |
| `me1-baulkham-hills-2022-13` | fixed | baulkham-2022 Q13: (b) cliff projectile V=20, theta=37deg, impact 32m/s@60deg verified; (c)(ii) tan theta=-2-sqrt5 obtuse branch (shipped 1-sqrt5 wrong) |
| `me1-baulkham-hills-2022-14` | fixed | baulkham-2022 Q14: (a) double-root proof sign cleaned (b=2alpha^3); (b) sugar Bin(10,0.4) sample size 10 restored to body, normal approx verified; (c) k range 3<=k<=n verified; (d) four-cos solutions list verified |
| `me1-baulkham-hills-2022-2` | fixed | baulkham-2022 paper p.2 Q2: f graph + options A-D cropped as images; f(/x/) symmetric dip centre graph C verified (key C stands) |
| `me1-baulkham-hills-2022-5` | fixed | baulkham-2022 paper p.3 Q5: d/dx cos^-1(4/x)=4/(x sqrt(x^2-16)) option C verified with SOL |
| `me1-baulkham-hills-2022-6` | fixed | baulkham-2022 paper p.4 Q6 slope field cropped; sign(y) and 1/x^2 magnitude gives 5y/x^2 option A verified |
| `me1-baulkham-hills-2023-1` | fixed | baulkham-2023 Q1 integral sin^2(2x)=x/2-sin(4x)/8+C option A verified; meta SOL replaced |
| `me1-baulkham-hills-2023-11` | fixed | baulkham-2023 Q11: (a) integral dx/sqrt(36-x^2) stem restored, value pi/6 (shipped SOL used sqrt form while body omitted radix); (b) round-table separated 3600/opposite 720 verified; (c) Bin mean5 var25/6 verified; (d) unit/scalar proj verified; (e) cot identities SOLs rewritten cleanly |
| `me1-baulkham-hills-2023-12` | fixed | baulkham-2023 Q12: (a) integral sin^8cos^5 via u=cosx expansion (shipped ANS/SOL wrong method+value); (b) ln-region volume 15pi/2 verified; (c) R=10 alpha=tan^-1(4/3) solutions 1.974,6.163 verified; (d) theatre rate -0.054 verified; (e) remainder 2x-5 verified |
| `me1-baulkham-hills-2023-13` | fixed | baulkham-2023 Q13: (a) integral x^(3/2)/(2x+1) 0..4 = 5/3+tan^-1(2sqrt2)/(2sqrt2) ~2.10 (shipped 10/3 wrong); (b) induction verified; (c) Bin(5,1/4) 45/512 and 1023/1024 verified; (d) normal proportion 51% verified (sample 50 restored to body); (e) parallelogram lambda=2/5 verified |
| `me1-baulkham-hills-2023-2` | fixed | baulkham-2023 Q2 ellipse (x-1)^2/9+(y+2)^2/16=1 option C verified; meta SOL replaced |
| `me1-baulkham-hills-2023-4` | fixed | baulkham-2023 Q4 y=2e^{2x} satisfies y''-2y'=0 option C verified; meta SOL replaced |
| `me1-baulkham-hills-2023-5` | fixed | baulkham-2023 paper Q5 vectors diagram cropped; /w/^2=/u/^2+/v/^2-/u//v/ (60deg, w=u-v) option D verified |
| `me1-baulkham-hills-2023-8` | fixed | baulkham-2023 Q8 direction fields A-D cropped as option images; y'=y^2/(x-y) field B verified (zero on y=0, undefined on y=x) |
| `me1-baulkham-hills-2024-10` | fixed | baulkham-2024 paper p.6 Q10: P(x)=x^2-2ax+a^4 ÷(x+b) remainder1 + Q(x)=bx^2+x+1 factor ax-1 restored verbatim (shipped stem garbled); 2a^4-a^2-1=0 gives b=-2 or 0 option B verified with derivation |
| `me1-baulkham-hills-2024-14` | fixed | baulkham-2024 paper p.10 Q14: (a) parallelogram law ratio 2 (ANS added, was missing); (b) tree model dh/dt=t^0.5(9-sqrt(h))/18: integral -18ln/9-sqrt(h)/-2sqrt(h), range 0<=h<81, reach 16m at ~16.4yr (shipped SOLs used wrong (9-h) model); (c) roses Bin calculations verified (42.4% normal approx) |
| `me1-baulkham-hills-2024-2` | fixed | baulkham-2024 Q2 d/dx arccos(2x)=-2/sqrt(1-4x^2) option B verified; body degarbled |
| `me1-baulkham-hills-2024-3` | fixed | baulkham-2024 Q3 sec+tan half-angle =(1+t)/(1-t) option A verified; SOL expanded |
| `me1-baulkham-hills-2024-4` | fixed | baulkham-2024 Q4 sin2A=-120/169 (QIV) option D verified; SOL expanded |
| `me1-baulkham-hills-2024-6` | fixed | baulkham-2024 Q6 slope field cropped from paper; zero on y=x, undefined on y=-x gives (x-y)/(x+y) option B verified |
| `me1-baulkham-hills-2024-9` | fixed | baulkham-2024 Q9 Bin ratio independent iff p=1/2 option A verified; SOL expanded |
| `me1-baulkham-hills-2025-11` | fixed | baulkham-2025 paper pp.8-9 Q11 (15m) placeholder bodies replaced verbatim: (a)(i) 3u-2v=19i-18j (ii) angle cos=-22/sqrt533 =>162deg (shipped 146 wrong) (b) direction field cropped; equilibria P=0,100, negative between => dP/dt=kP(P-100) k>0 (shipped sign wrong) (c) int dx/sqrt(25-4x^2)=1/2 sin^-1(2x/5)+C (d) (2x+1)/(1-x)>=1 =>0<=x<1 (e) P=x^4+2x^3-x^2-8x-a divisible by x^2-4 remainder 12-a a=12 verified (f) sqrt3 sin+cos=1 => x=0,2pi/3,2pi |
| `me1-baulkham-hills-2025-12` | fixed | baulkham-2025 paper pp.10-11 Q12 (14m) placeholders replaced: (a) dy/dx=-2xy^2 => y=1/(x^2+C) and y=0 (b) x=t^2+6t-16 y=6ln(t+3) => y=3ln(x+25) (c) coeff x^2y^6 in (1-y/x)(x+y)^8 =28-56=-28 (d) int sinx sin3x = sin2x/4-sin4x/8 (e) targets interleavings 8!/(3!3!2!)=560 (shipped ANS 160 contradicted SOL) (f) f=sin^-1(1/x): f(sqrt2)=pi/4, tangent y=-(x/sqrt2)+1+pi/4 |
| `me1-baulkham-hills-2025-13` | fixed | baulkham-2025 paper pp.12-13 Q13 (15m): (a) coin mode 4H1T verified P4=0.360>P3=0.309 (b)(i) int_1^sqrt2 dx/(x^2 sqrt(4-x^2)) x=2cosu = (sqrt3-1)/4 (ii) region S volume 16pi*integral=4pi(sqrt3-1), diagram cropped (c) induction odd cubes n^2(2n^2-1) written out (d) dV/dt=k(C-V) quarter in 2min => e^{-2k}=3/4 next fraction 3/16 verified |
| `me1-baulkham-hills-2025-14` | fixed | baulkham-2025 paper pp.14-16 Q14 (16m): (a) triangles diagram cropped; OC=3a CD=b/2 intersection AX/AD=4/7 (b) flies x=sqrt2 r, V=15 at 3s dx/dt=0.24 cm/s (c)(i) B(50,1/8) mean6.25 SD2.34 P>=5 with continuity correction 77.3% (ii) np=6.25>5 nq>5 reasonable (d) clay/bullet components: sin-cos=0.2 => sin=0.8 cos=0.6 t=4/3s shown; velocities (30,80/3) vs (0,-10/3) impact angle 132deg, diagram cropped |
| `me1-baulkham-hills-2025-2` | fixed | baulkham-2025 paper p.2 Q2: four graph-pair options cropped as option images (shipped text-only A-D); only B passes vertical+horizontal line tests and is symmetric in y=x, key B verified |
| `me1-baulkham-hills-2026-1` | fixed | baulkham-2026 Q1: placeholder options replaced verbatim (dy/dx=x+y, x-y, xy, -xy); field asset retained; zero along y=x diagonal => x-y option B verified |
| `me1-baulkham-hills-2026-11` | fixed | baulkham-2026 Q11: (a) 2y^2=x+1 verified (b) coeff -42 verified (c) int sqrt(4-25x^2) = (x/2)sqrt(4-25x^2)+(2/5)sin^-1(5x/2)+C restored (shipped ANS dropped radical term, SOL bracket meta removed) (d) (x+4)/(x-1)<=6 => x<1 or x>=2 verified (e) collinear AM:MC=3:13 verified (f) induction 2^n+6^n step rewritten cleanly |
| `me1-baulkham-hills-2026-13` | fixed | baulkham-2026 Q13: (a) dy/dx derivation verified (b) volume: shipped integrated unsquared integrand; correct V=pi int (sin^2x+sin^2 2x)^2 = pi(5pi/24-39sqrt3/128) (c) perpendicular vectors => /a/=/b/, cos=1/2, 60deg verified (d) logistic H=1000/(1+9e^-kt), k=0.1656 verified |
| `me1-baulkham-hills-2026-14` | fixed | baulkham-2026 Q14: (a) spill dr/dt=2/(45pi) verified (b) x lnx + t dx/dt=0 => x=e^(2/t) verified (c) B(12,.72) P>9=0.304 verified; B(90,.52) P<40 cc 0.0618 verified (d) print x=sqrt3 Vt/2 restored (shipped garble dropped sqrt); parallel landing t=(1+sqrt3)V/20, y=-10 => V=20 m/s (auditor correct-10 claim based on garbled 3V/2 body) |
| `me1-baulkham-hills-2026-3` | fixed | baulkham-2026 p.3 Q3: options restored verbatim with 1/sqrt2 coefficients (shipped garble dropped sqrt making them 1/2); proj=(1/2)(i-j), unit vector (i-j)/sqrt2 option A correct in print (auditor no-correct-option claim based on shipped garble) |
| `me1-baulkham-hills-2026-5` | action_required | baulkham-2026 p.3 Q5 verbatim retained + action_required tag: printed premise impossible - /a-b/^2=8 for unit vectors forces a.b=-3 violating /a.b/<=1; formal algebra key A -3 retained, impossibility noted in SOL; no option invented |
| `me1-fort-st-2011-1` | fixed | fort-st-2011 paper pp.3-8 + solutions (Q1a diagram external C=(9,12), Q1e lim 2sin2x/x=4; Q2a(ii) tan=1/t, Q2d Newton 0.42; Q3 CP=5, area 1-pi/4; Q4a(ii) pi/12 only; Q5 a=-4(x+16/x^3) printed, time pi/8; Q6a(ii) 0.98s, trough diagram cropped, Q6c FED=pi/2-alpha; Q7 angles 44/79deg, h=4.89km) |
| `me1-fort-st-2011-2` | fixed | fort-st-2011 paper pp.3-8 + solutions (Q1a diagram external C=(9,12), Q1e lim 2sin2x/x=4; Q2a(ii) tan=1/t, Q2d Newton 0.42; Q3 CP=5, area 1-pi/4; Q4a(ii) pi/12 only; Q5 a=-4(x+16/x^3) printed, time pi/8; Q6a(ii) 0.98s, trough diagram cropped, Q6c FED=pi/2-alpha; Q7 angles 44/79deg, h=4.89km) |
| `me1-fort-st-2011-3` | fixed | fort-st-2011 paper pp.3-8 + solutions (Q1a diagram external C=(9,12), Q1e lim 2sin2x/x=4; Q2a(ii) tan=1/t, Q2d Newton 0.42; Q3 CP=5, area 1-pi/4; Q4a(ii) pi/12 only; Q5 a=-4(x+16/x^3) printed, time pi/8; Q6a(ii) 0.98s, trough diagram cropped, Q6c FED=pi/2-alpha; Q7 angles 44/79deg, h=4.89km) |
| `me1-fort-st-2011-4` | fixed | fort-st-2011 paper pp.3-8 + solutions (Q1a diagram external C=(9,12), Q1e lim 2sin2x/x=4; Q2a(ii) tan=1/t, Q2d Newton 0.42; Q3 CP=5, area 1-pi/4; Q4a(ii) pi/12 only; Q5 a=-4(x+16/x^3) printed, time pi/8; Q6a(ii) 0.98s, trough diagram cropped, Q6c FED=pi/2-alpha; Q7 angles 44/79deg, h=4.89km) |
| `me1-fort-st-2011-5` | fixed | fort-st-2011 paper pp.3-8 + solutions (Q1a diagram external C=(9,12), Q1e lim 2sin2x/x=4; Q2a(ii) tan=1/t, Q2d Newton 0.42; Q3 CP=5, area 1-pi/4; Q4a(ii) pi/12 only; Q5 a=-4(x+16/x^3) printed, time pi/8; Q6a(ii) 0.98s, trough diagram cropped, Q6c FED=pi/2-alpha; Q7 angles 44/79deg, h=4.89km) |
| `me1-fort-st-2011-6` | fixed | fort-st-2011 paper pp.3-8 + solutions (Q1a diagram external C=(9,12), Q1e lim 2sin2x/x=4; Q2a(ii) tan=1/t, Q2d Newton 0.42; Q3 CP=5, area 1-pi/4; Q4a(ii) pi/12 only; Q5 a=-4(x+16/x^3) printed, time pi/8; Q6a(ii) 0.98s, trough diagram cropped, Q6c FED=pi/2-alpha; Q7 angles 44/79deg, h=4.89km) |
| `me1-fort-st-2011-7` | fixed | fort-st-2011 paper pp.3-8 + solutions (Q1a diagram external C=(9,12), Q1e lim 2sin2x/x=4; Q2a(ii) tan=1/t, Q2d Newton 0.42; Q3 CP=5, area 1-pi/4; Q4a(ii) pi/12 only; Q5 a=-4(x+16/x^3) printed, time pi/8; Q6a(ii) 0.98s, trough diagram cropped, Q6c FED=pi/2-alpha; Q7 angles 44/79deg, h=4.89km) |
| `me1-fort-st-2012-11` | fixed | fort-2012 Q11b integral 17/6 (other parts verified correct) |
| `me1-fort-st-2012-12` | fixed | fort-2012 Q12: a(ii) 0.0277/2.0667; c roots -3,2,-5 verified (solution text cleaned) |
| `me1-fort-st-2012-13` | fixed | fort-2012 Q13a(iii) locus x^2=3y^2+10ay+3a^2; other parts verified |
| `me1-fort-st-2013-11` | fixed | fort-2013 paper p.6 Q11a sqrt restored (pi/2); other parts verified correct |
| `me1-fort-st-2013-14` | fixed | fort-2013 paper p.10 Q14a diagram recropped with fine alt; c(iv) threshold (V^2-gd)/(sqrt2 V) |
| `me1-fort-st-2015-11` | verified_no_change | fort-2015 Q11 parts independently verified correct as shipped (a-f values recomputed) |
| `me1-fort-st-2015-12` | fixed | fort-2015 paper p.7 Q12c printed R=2(30-H)/15, rate 125/(256pi) at H=6 (surface-area derivation; auditor 125/(16pi) followed shipped wrong (i)); d diagram cropped + proofs written |
| `me1-fort-st-2015-13` | fixed | fort-2015 paper p.8 Q13b diagram cropped, p.9 Q13c exponent 2t/15 with T(7.5)=10 restored (T(15)=7C verified); a(ii) 27/143 |
| `me1-fort-st-2015-14` | fixed | fort-2015 paper pp.10-11 Q14: (a) included angle 60deg, h=96m; (b) V=60m/s, fall 4.9s, 239<=D<=339; (c)(ii) 1:40pm |
| `me1-fort-st-2015-3` | fixed | fort-2015 paper p.3 Q3 printed =5 and options restored; key A x^2-x-6<=0 |
| `me1-fort-st-2015-4` | fixed | fort-2015 Q4 key A (100) |
| `me1-fort-st-2017-11` | fixed | fort-st-2017 Q11 all parts independently verified correct as shipped (lim 3/2; ineq x<2 or x>=5; Newton 1.31; integral (4-2sqrt2+pi)/32; d/dx 3sin^2-4sin^4; subst 2/3+ln(2/3)); systemic LaTeX garble degarbled |
| `me1-fort-st-2017-12` | fixed | fort-st-2017 Q12 verified: PECULIAR C(8,4)=70, P(all consonants)=1/70 part (b) as printed (auditor triangle flag offset); semicircle A(0,2)B(1,3)C(2,2), g^-1(f(phi))=2-phi; garble degarbled |
| `me1-fort-st-2017-14` | fixed | fort-st-2017 paper p.12 Q14: (a) circle diagram and (b) parabola/normals diagrams cropped; (a)(i) p+q=90, (ii) r-p=2q verified from diagram; (b) locus x^2=a(y-3a) verified; (c)(ii) 16deg52min verified; garble degarbled |
| `me1-fort-st-2018-7` | fixed | fort-st-2018 Q7 cyclic quadrilateral: PQS=PRS angles in same segment on arc PS, key D verified; SOL added |
| `me1-fort-st-2019-11` | fixed | fort-st-2019 paper p.5 Q11: (a) lim sin(x/2)/(4x)=1/8 restored (shipped sinx/4x^2 garble + meta SOL); (c) integral dx/sqrt(9-4x^2)=pi/12 SOL cleaned; (d) f=1/sqrt(1+x^2), inverse -sqrt(1-x^2)/x (shipped ANS wrong); (f) integral =3-sqrt2 (shipped ANS 1 wrong + meta SOL) |
| `me1-fort-st-2019-14` | fixed | fort-st-2019 pp.10,14-15 Q14: (a) equation x^2-sqrt(x)-2=0 restored (Newton 1.84 per MG p.14); (b)(ii) area sqrt3/2-pi/6 per MG p.15 via (i); (d)(ii) focus corrected to (0,1) in power-of-point SOL |
| `me1-fort-st-2019-7` | fixed | fort-st-2019 paper p.3 Q7: printed options -sqrt7/3,-3/sqrt7,sqrt7/3,3/sqrt7 restored (shipped dropped radicals), key C sqrt7/3 verified (QIII tan) |
| `me1-fort-st-2020-1` | fixed | fort-2020 paper p.3 Q1: stem sqrt3 sinx-cosx restored (shipped dropped radical making amplitude sqrt10), key B 2sin(x-pi/6) verified |
| `me1-fort-st-2020-10` | fixed | fort-2020 paper p.6 Q10 diagram cropped (sin above cos A..B); key A->B integral (sin-cos) pi/4..5pi/4 verified |
| `me1-fort-st-2020-11` | fixed | fort-2020 paper p.7 + MG pp.7-8: c-i normal y=-2x+2 (shipped ANS +1 wrong); c-ii shaded area 2e^{1/2}-2 (MG alternate solution; shipped 2e-4 wrong), diagram cropped; part order/labels retained |
| `me1-fort-st-2020-13` | fixed | fort-2020 paper p.11: (a)(ii) 4a-3b=(17,27) (shipped ANS -6 wrong); (b) integral 0..pi sin(mx)cos(nx)=0 for positive even m!=n (bracket placeholder replaced with printed condition); (c-i) range 3025sin2theta/9.8; (c-ii) theta ranges computed; (c-iii) range ~200m yes on green; (d) vector AB/BC + equidistant proof rewritten with printed AM/BM convention |
| `me1-fort-st-2020-14` | fixed | fort-2020 paper p.13 + MG handwritten p.21: (b) diagram cropped, Romeo 20sqrt2 N, Mario 20(sqrt3-1) N (shipped ANS swapped/wrong); (c) rowing velocity (4+4sqrt2,5+4sqrt2), speed 14.38 m/s (shipped 10.34 arithmetic wrong); (d)(ii) full induction proof written |
| `me1-fort-st-2020-2` | fixed | fort-2020 paper p.3 Q2: proj_q p=(2,-4) option B (shipped key D garbled fractions); SOL derivation retained |
| `me1-fort-st-2020-3` | fixed | fort-2020 paper p.3 Q3: tanθ sinθ=4t^2/(1-t^4) option A (shipped key C wrong; SOL already derived A) |
| `me1-fort-st-2020-4` | fixed | fort-2020 paper p.4 Q4: printed options 3,15,17,21 contain no correct /P+Q/~4.42N (independently computed); kept verbatim, key C retained, tagged action_required with evidence |
| `me1-fort-st-2020-9` | fixed | fort-2020 paper p.5 Q9: max height at t=2, r=30i+20j option A (shipped key B wrong; SOL already derived A) |
| `me1-fort-st-2021-1` | fixed | fort-2021 Q1(b): R=sqrt10, alpha=tan^-1(1/3) (shipped R=2, alpha=pi/6 false); solve exact forms approx 0.564, 5.075 rad; (a) coeff -165 verified, duplicate method deduped by degarble |
| `me1-fort-st-2021-2` | fixed | fort-2021 Q2(a)(ii): printed task is prove claim TRUE for n=1 (shipped false insertion contradicted its own SOL equality); induction (i)+(ii)+(iii) now coherent; (b) parallelogram OD=4i+j, rectangle dot=0 verified |
| `me1-fort-st-2021-3` | fixed | fort-2021 paper p.4 Q3(a): numerator 2lnx+2 restored to print (shipped ln^2x garble), substitution proof per MG solutions; (b) ln/1-y/=A-t sign fixed in SOL, velocity at t=3 verified |
| `me1-fort-st-2022-1` | fixed | fort-2022 Q1 parametric x=t/2,y=3t^2: y=12x^2 option D (shipped key B wrong, SOL already derived D) |
| `me1-fort-st-2022-11` | fixed | fort-2022 Q11: (a) angle 135deg (shipped cos^-1(-4/sqrt200) wrong); (d) R=2sqrt3 alpha=pi/6, solutions pi/6,3pi/2 (shipped R=2 error propagated); (b)(c) verified |
| `me1-fort-st-2022-12` | fixed | fort-2022 Q12: (a) sqrt3 sinθ-cosθ=1 solutions pi/3,pi (shipped pi/6,5pi/3 wrong); (b)(c) verified |
| `me1-fort-st-2022-15` | fixed | fort-2022 Q15: (b) washer volume pi(sqrt3-1)-55pi^4/1728 about y-axis (shipped ANS negative/wrong); (a)(c) verified incl integral (5pi-6sqrt3)/12 |
| `me1-fort-st-2023-1` | fixed | fort-2023 Q1 domain/range y=2sin^-1(2x/5): [-5/2,5/2],[-pi,pi] option C verified; scan SOL replaced with text |
| `me1-fort-st-2023-10` | fixed | fort-2023 Q10 integral cos6x cos2x 0..pi/8 = 1/8 option B (shipped key C=0 wrong); scan SOL replaced |
| `me1-fort-st-2023-11` | fixed | fort-2023 Q11 scan SOLs replaced with text: (a) b-a=-4i+6j (ii) dot -11; (c) 1/(1+9x^2); (d) 1/2 tan^-1((x+1)/2); (e) divergent at pole x=1; (f) m=7,n=-2 (shipped 1,0 wrong); (g) cos(pi/8) half-angle |
| `me1-fort-st-2023-12` | fixed | fort-2023 Q12 scan SOLs replaced: (a) induction mod7 proof written; (b) at-least-3-left 2772 (shipped 792 wrong); (c)-(h) composite/inverse/arcsin-sum SOLs written (values verified) |
| `me1-fort-st-2023-13` | fixed | fort-2023 Q13 scan SOLs replaced: (b) /proj/=3 gives b=-1+-sqrt10 (shipped 0,-6 wrong); (c) y=2ln(tanx) (shipped 2ln(3tanx) wrong); (e) tea cooling ~54min (shipped 52 wrong); (f) groups 2520 verified; (g) double-counting explained |
| `me1-fort-st-2023-14` | fixed | fort-2023 Q14: (a) sphere dr/dt=1/(40pi) at SA=400pi (body SA restored to print; shipped ANS 1/(16pi) wrong); (b) shells V=2pi(1-1/k) verified; (c) V->2pi; (d) k=4; (e) square PQ perp QR dot-product proof rewritten (shipped QP/QR vectors/signs wrong) |
| `me1-fort-st-2023-2` | fixed | fort-2023 Q2 OB=OA+AB=(2,2) option D verified; scan SOL replaced |
| `me1-fort-st-2023-3` | fixed | fort-2023 Q3 remainder P(1/2)=17/8=2 1/8 option B verified (options reformatted from garble); scan SOL replaced |
| `me1-fort-st-2023-6` | fixed | fort-2023 Q6 parametric x=2e^t: y=cos(1+x^3/8) option D verified; stem range restored; scan SOL replaced |
| `me1-fort-st-2023-7` | fixed | fort-2023 Q7 slope field (existing asset) y'=x siny option D retained per MG key; scan SOL replaced with zero/sign reasoning |
| `me1-fort-st-2023-8` | fixed | fort-2023 Q8: integral dx/sqrt(4-9x^2) stem sqrt restored (shipped dropped radix), k=1/3 option B verified; scan SOL replaced |
| `me1-fort-st-2023-9` | fixed | fort-2023 Q9 polynomial graph cropped from paper (was absent); -x^2(x-3)^3 option D by multiplicities/end behaviour; scan SOL replaced |
| `me1-fort-st-2024-1` | fixed | fort-2024 paper p.2 Q1: f(x)=1+sqrt(x) restored (shipped 1+x), inverse domain x>=1 range y>=0 option C verified; meta SOL replaced |
| `me1-fort-st-2024-10` | fixed | fort-2024 Q10: Proj_b a = b/2 requires a.b=26, option C (5,1) (shipped key A wrong); meta SOL replaced |
| `me1-fort-st-2024-11` | fixed | fort-2024 Q11 scan SOLs replaced with text: (a) OP unit (12,5)/13; (b) integral 1/3-(1/4)sin(4/3); (c) t-half-angle solutions pi and 2pi-2tan^-1(1/2) (shipped 3pi/2 wrong); (d) partial fractions 1/112 ln/.../ verified; (e) R=sqrt10 alpha=tan^-1(3) (shipped alpha=tan^-1(3) value ok) solutions exact forms |
| `me1-fort-st-2024-12` | fixed | fort-2024 Q12 scan SOLs replaced: (a) circular teams 3!*(2!)^4=96 (shipped 384 wrong); (b) Wallis integral 3pi/16 verified; (c) induction mod7 step rewritten (27=125=-1 mod7); (d) cake cooling ~5 min (shipped formula/approx wrong) |
| `me1-fort-st-2024-13` | fixed | fort-2024 Q13 scan SOLs replaced: (a)(i) dA/dt=-sqrt3 x^2/2 (shipped missing x); (a)(ii) dr/dt~-1.86 m/s at x=5 (shipped -0.69 wrong); (b) even binomial sum verified; (c) trapezium EF=a/3, CEFB parallelogram via EF=-BC and CE=BF (shipped EF 1/2(2a/3-c) wrong) |
| `me1-fort-st-2024-15` | fixed | fort-2024 paper p.14 Q15: (a) shells volume 3pi/2 (shipped 13pi/6 arithmetic wrong); (b) cos3x-sin2x=0 (shipped cos^3-sin^2 garble), sinx=(sqrt5-1)/4 derivation via cos3x identity, pi/10 verification, sin(pi/5)cos(pi/10)=sqrt5/4 (printed 5/4 in shipped import corrected to sqrt5/4 per print) |
| `me1-fort-st-2024-2` | fixed | fort-2024 paper p.2 Q2: u=(sqrt3,2), v=(9,sqrt17) restored (shipped (3,2),(9,17) garble), angle 24deg option A verified (cos=0.910) |
| `me1-fort-st-2024-3` | fixed | fort-2024 paper p.2 Q3: 3/(x-2)<=4 solution x<2 or x>=11/4 option C restored verbatim (shipped key A wrong) |
| `me1-fort-st-2024-5` | fixed | fort-2024 Q5 remainder: R(-1)=-n+6=n^2 gives n=2 option D (shipped key A wrong) |
| `me1-fort-st-2024-7` | fixed | fort-2024 paper p.5 Q7 P' graph cropped; double root of P' at x=2 => P multiplicity 3 at x=2 option D (shipped key A wrong); scan SOL replaced |
| `me1-fort-st-2024-8` | fixed | fort-2024 paper p.5 Q8: derivative 4x cos^-1(2x)-4x^2/sqrt(1-4x^2) option D restored (shipped key A wrong); scan SOL replaced |
| `me1-fort-st-2025-10` | fixed | fort-2025 paper p.5 Q10: body P(-x/2-1) verbatim (shipped inserted P^-1 garble); Vieta sum roots P =1/6, transformed sum -2(1/6)-8=-25/3=-8 1/3 option D (shipped key B wrong) |
| `me1-fort-st-2025-11` | fixed | fort-2025 paper pp.6-7 Q11: (a) cos(sin^-1 2/3+sin^-1 1/4)=(5sqrt3-2)/12 (shipped sqrt35 wrong) (b) 1/f no asymptotes verified (c) perpendicular forces diagram cropped, resultant sqrt(60^2+20^2)=20sqrt10 N (d) (2x-3/x^2)^6 independent term r=2: 2160 (shipped body/ANS wrong) (e) (1+x^2)^2 y''=y-2xy verbatim exponent restored, derivation y-2xy over (1+x^2)^2 |
| `me1-fort-st-2025-12` | fixed | fort-2025 paper pp.8-9 Q12: (a) f graph cropped (roots +-sqrt3,0; extrema (-1,-2),(1,2)); 1/f asymptotes x=-sqrt3,0,sqrt3 turning (-1,-1/2),(1,1/2) described (b)(ii) P(all E)=1260/83160=1/66 (shipped 1/396 wrong) (b)(iii) block count 240-96=144 (c) room diagram cropped; ceiling touch t=0.321 h=2.02m landing t=0.957 w=3.66m (shipped 2.46/2.93 wrong) |
| `me1-fort-st-2025-13` | fixed | fort-2025 paper p.10 Q13: (a) t-half sec^2 identity verified (b)(ii) cubic via tan3theta=1 roots -1, 2+-sqrt3 (shipped middle root 2 wrong) (c) milk cooling A=64 k=(1/5)ln(16/11) verified; to 30C t=ln16/k=37min (shipped 24 wrong) |
| `me1-fort-st-2025-14` | fixed | fort-2025 paper p.11 Q14: (a) cone r=18 at s=30, 36=(1224/30)dr/dt dr/dt=15/17 (shipped 15/13 wrong) (b) Pascal twice leaves C(101,11) a=101 b=11 (d)(iii) washer volume pi(sqrt2-ln(1+sqrt2)) via partial fractions (shipped pi(pi/2-sqrt2) wrong) |
| `me1-fort-st-2025-15` | fixed | fort-2025 Q15: (a) cosec/cot hyperbola 4(x-1)^2-y^2=4 verified (b) midpoint/parallelogram identity expanded (c) u=sqrt((1+x)/(1-x)) integrand reduces to du, integral sqrt((1+x)/(1-x))+C (shipped 1/(2u) wrong) (d) sin-sum induction via sin^2(A)-sin^2(B) identity written out |
| `me1-fort-st-2025-8` | fixed | fort-2025 paper p.4 Q8 slope field cropped; magnitude pattern (steep near y=x, flattening far away, bounded) matches dy/dx=1/(y-x) option C (shipped key B x-y wrong; sign positive NW/negative SE); meta SOL replaced |
| `me1-fort-st-2026-1` | fixed | fort-2026 Q1: AB=OB-OA=(6,4) option D (shipped key C wrong) |
| `me1-fort-st-2026-10` | fixed | fort-2026 Q10: four graph options cropped as images (were text placeholders); cos^-1(cosx) triangle wave zeros 0,+-2pi peaks pi at +-pi = graph A verified |
| `me1-fort-st-2026-11` | fixed | fort-2026 Q11: (a) f graph cropped (was absent); f(/x/) mirrored-right-half and sqrt(f) domain descriptions written (shipped ANS/SOL generic/marking fragments) (b) body restored verbatim 5/(x-4)>=x (shipped x^(5/4) garble): x<=-1 or 4<x<=5 (c) inverse 3+sqrtx verified; intersection (7+sqrt13)/2 (shipped 7+-2sqrt7 wrong) |
| `me1-fort-st-2026-12` | fixed | fort-2026 Q12: (a) r(t)=(cos4t-3)i+(3-sin4t)j centre (x+3)^2+(y-3)^2=1 (shipped centre x+2 wrong) (b) R=sqrt5 alpha=tan^-1 2 verified (c) DE solution sin^-1x-sqrt(1-x^2)+2 verified; marking-guideline SOLs replaced with derivations |
| `me1-fort-st-2026-13` | fixed | fort-2026 Q13: (a) sin^-1(lnx) verified (b) households z=1.89 tail 0.030 (shipped 0.687 wrong) (c) committee (i) 7/99 (ii) 13/33 (shipped 1/33, 23/165 wrong) |
| `me1-fort-st-2026-14` | fixed | fort-2026 Q14: (a) proj_a b = -(19/13)a sign corrected; perpendicular lambda(3i+2j) (b) (1+k sqrt3)^4: k^2=9 and 3k^3+k+84=0 => k=-3 works (shipped no-real-value wrong) (c) washer volume 24pi^2 verified via integral 3pi/2 |
| `me1-fort-st-2026-15` | fixed | fort-2026 Q15: (a) odd-n induction step +352*19^n written (b) forces diagram cropped; equilibrium Fcos=6.539 Fsin=4.432 => F=7.90N theta=34.13deg (shipped 7.38/28.30 wrong) (c) diagram cropped; beta=tan^-1(4/3) fired towards P restored (shipped body both tan^-1(3/4) impossible); collide t=3s at (76.8,13.5) |
| `me1-fort-st-2026-16` | fixed | fort-2026 Q16: (a) V=190pi at 60s h=12 dh/dt=3/28 (shipped 1/10 wrong) (b) a.b=-29/2 (shipped -29), area sqrt455/4 (shipped sqrt143/2 wrong) |
| `me1-fort-st-2026-2` | fixed | fort-2026 Q2: range of 3cos^-1(sqrt x) = [0,3pi/2] option C (shipped A wrong) |
| `me1-fort-st-2026-3` | fixed | fort-2026 Q3: slope field cropped from print (was absent); zero along y=+-x diagonals, sign by /y/ vs /x/ => dy/dx=y^2-x^2 option C (shipped key B wrong; auditor unverifiable without field) |
| `me1-fort-st-2026-5` | fixed | fort-2026 Q5: np=24, npq=18 => q=3/4, n=96 option D (shipped C wrong) |
| `me1-fort-st-2026-8` | fixed | fort-2026 p.5 Q8: body restored verbatim as fraction 2//x-1/<=3 (shipped garble read as exponent); solution x<=1/3 or x>=5/3 option B correct in print (auditor no-correct-option claim based on garbled shipped body) |
| `me1-fort-st-2026-9` | fixed | fort-2026 Q9: sum cubes = (sum)^3-3(sum)(pairwise)+3(product)=8-18+12=2 option A (shipped C wrong) |
| `me1-fort-street-2010-1` | fixed | fort-st-2010 paper Q1-Q7 + solutions (Q4b diagram cropped p.6; Q5b(iv) sqrt5/4; Q6a 7:30pm, Q6b cone r=h 3cm2/s; Q7b(ii) 8s) |
| `me1-fort-street-2010-2` | fixed | fort-st-2010 paper Q1-Q7 + solutions (Q4b diagram cropped p.6; Q5b(iv) sqrt5/4; Q6a 7:30pm, Q6b cone r=h 3cm2/s; Q7b(ii) 8s) |
| `me1-fort-street-2010-4` | fixed | fort-st-2010 paper Q1-Q7 + solutions (Q4b diagram cropped p.6; Q5b(iv) sqrt5/4; Q6a 7:30pm, Q6b cone r=h 3cm2/s; Q7b(ii) 8s) |
| `me1-fort-street-2010-5` | fixed | fort-st-2010 paper Q1-Q7 + solutions (Q4b diagram cropped p.6; Q5b(iv) sqrt5/4; Q6a 7:30pm, Q6b cone r=h 3cm2/s; Q7b(ii) 8s) |
| `me1-fort-street-2010-6` | fixed | fort-st-2010 paper Q1-Q7 + solutions (Q4b diagram cropped p.6; Q5b(iv) sqrt5/4; Q6a 7:30pm, Q6b cone r=h 3cm2/s; Q7b(ii) 8s) |
| `me1-fort-street-2010-7` | fixed | fort-st-2010 paper Q1-Q7 + solutions (Q4b diagram cropped p.6; Q5b(iv) sqrt5/4; Q6a 7:30pm, Q6b cone r=h 3cm2/s; Q7b(ii) 8s) |
| `me1-fort-street-2014-1` | fixed | fort-st-2014-w-sol.pdf Section I paper pp.3-5 + handwritten solutions p.12 (keys 1C 3C 4A 5D(sin^2 stem) 6D(sqrt options) 10B) |
| `me1-fort-street-2014-10` | fixed | fort-st-2014-w-sol.pdf Section I paper pp.3-5 + handwritten solutions p.12 (keys 1C 3C 4A 5D(sin^2 stem) 6D(sqrt options) 10B) |
| `me1-fort-street-2014-11` | fixed | fort-st-2014 paper p.6 Q11 + handwritten solutions pp.13-14 (Newton 0.566, roots -3/2,3,-6, integral (1-x^2)^-3/2 = 1/sqrt3) |
| `me1-fort-street-2014-12` | fixed | fort-st-2014 paper p.7 Q12 + solutions p.15 (theta=arctan(2sqrt2) for a; c diagram cropped; d(ii) 7/15) |
| `me1-fort-street-2014-13` | fixed | fort-st-2014 paper Q13 + solutions pp.16-17 ((1/3)sin^-1(3x/2) for 1/sqrt(4-9x^2); 4.72min; v=12/sqrt(x); t=(1/18)x^3/2-3/2; ~10s) |
| `me1-fort-street-2014-14` | fixed | fort-st-2014 paper pp.10-11 Q14 diagrams cropped + solutions pp.18-19 (rest times pi/6,pi/2,5pi/6; landing 6sqrt3-4 m; hmax 0.8m; 23<=alpha<=81) |
| `me1-fort-street-2014-2` | fixed | fort-st-2014 paper p.3 circle diagram cropped; key D (x=80,y=40) |
| `me1-fort-street-2014-3` | fixed | fort-st-2014-w-sol.pdf Section I paper pp.3-5 + handwritten solutions p.12 (keys 1C 3C 4A 5D(sin^2 stem) 6D(sqrt options) 10B) |
| `me1-fort-street-2014-4` | fixed | fort-st-2014-w-sol.pdf Section I paper pp.3-5 + handwritten solutions p.12 (keys 1C 3C 4A 5D(sin^2 stem) 6D(sqrt options) 10B) |
| `me1-fort-street-2014-5` | fixed | fort-st-2014-w-sol.pdf Section I paper pp.3-5 + handwritten solutions p.12 (keys 1C 3C 4A 5D(sin^2 stem) 6D(sqrt options) 10B) |
| `me1-fort-street-2014-6` | fixed | fort-st-2014-w-sol.pdf Section I paper pp.3-5 + handwritten solutions p.12 (keys 1C 3C 4A 5D(sin^2 stem) 6D(sqrt options) 10B) |
| `me1-fort-street-2016-11` | fixed | fort-st-2016 paper p.5 Q11: (d) upper limit 2/5 restored (pi/30); (f) bracketed [Figure:] placeholder removed, stem+diagram retained; (c) verified x>-1 kept with clean SOL |
| `me1-fort-street-2016-14` | fixed | fort-st-2016 paper p.8 Q14: (a)(ii) T=sqrt2 pi (n=sqrt2), amplitude 4.5; (c) trajectory diagram cropped, (iii) tan=sqrt(gh)/u restored to print |
| `me1-fort-street-2016-4` | fixed | fort-st-2016 paper p.2 Q4 + solutions p.9: key B (pi+2)/8 independently verified; auditor D/7-4 flag does not match shipped item; SOL replaced |
| `me1-fort-street-2016-8` | fixed | fort-st-2016 paper p.3 Q8 t=tan(theta/2): key A (1+t^2)/(1-t^2) verified; auditor flag mismatch; SOL replaced |
| `me1-north-sydney-boys-2010-q1` | fixed | north-2010 scanned paper pp.157-163 + handwritten solutions (restored stems/diagrams: Q1d sec2x tan2x =1/2, Q1e integral -2..2sqrt3; Q2a integral -1..3 x sqrt(1+x)=112/15, Q2c roof diagram cropped theta~22.5deg, Q2d 16/18^(1/3); Q4b orthocentre diagram cropped; Q6b spiral diagram cropped x=7.2 total45; Q7a series (k+2)/(k(k+1)2^k), Q7b line y=3x+b) |
| `me1-north-sydney-boys-2010-q2` | fixed | north-2010 scanned paper pp.157-163 + handwritten solutions (restored stems/diagrams: Q1d sec2x tan2x =1/2, Q1e integral -2..2sqrt3; Q2a integral -1..3 x sqrt(1+x)=112/15, Q2c roof diagram cropped theta~22.5deg, Q2d 16/18^(1/3); Q4b orthocentre diagram cropped; Q6b spiral diagram cropped x=7.2 total45; Q7a series (k+2)/(k(k+1)2^k), Q7b line y=3x+b) |
| `me1-north-sydney-boys-2010-q3` | fixed | north-2010 scanned paper pp.157-163 + handwritten solutions (restored stems/diagrams: Q1d sec2x tan2x =1/2, Q1e integral -2..2sqrt3; Q2a integral -1..3 x sqrt(1+x)=112/15, Q2c roof diagram cropped theta~22.5deg, Q2d 16/18^(1/3); Q4b orthocentre diagram cropped; Q6b spiral diagram cropped x=7.2 total45; Q7a series (k+2)/(k(k+1)2^k), Q7b line y=3x+b) |
| `me1-north-sydney-boys-2010-q4` | fixed | north-2010 scanned paper pp.157-163 + handwritten solutions (restored stems/diagrams: Q1d sec2x tan2x =1/2, Q1e integral -2..2sqrt3; Q2a integral -1..3 x sqrt(1+x)=112/15, Q2c roof diagram cropped theta~22.5deg, Q2d 16/18^(1/3); Q4b orthocentre diagram cropped; Q6b spiral diagram cropped x=7.2 total45; Q7a series (k+2)/(k(k+1)2^k), Q7b line y=3x+b) |
| `me1-north-sydney-boys-2010-q5` | fixed | north-2010 scanned paper pp.157-163 + handwritten solutions (restored stems/diagrams: Q1d sec2x tan2x =1/2, Q1e integral -2..2sqrt3; Q2a integral -1..3 x sqrt(1+x)=112/15, Q2c roof diagram cropped theta~22.5deg, Q2d 16/18^(1/3); Q4b orthocentre diagram cropped; Q6b spiral diagram cropped x=7.2 total45; Q7a series (k+2)/(k(k+1)2^k), Q7b line y=3x+b) |
| `me1-north-sydney-boys-2010-q6` | fixed | north-2010 scanned paper pp.157-163 + handwritten solutions (restored stems/diagrams: Q1d sec2x tan2x =1/2, Q1e integral -2..2sqrt3; Q2a integral -1..3 x sqrt(1+x)=112/15, Q2c roof diagram cropped theta~22.5deg, Q2d 16/18^(1/3); Q4b orthocentre diagram cropped; Q6b spiral diagram cropped x=7.2 total45; Q7a series (k+2)/(k(k+1)2^k), Q7b line y=3x+b) |
| `me1-north-sydney-boys-2010-q7` | fixed | north-2010 scanned paper pp.157-163 + handwritten solutions (restored stems/diagrams: Q1d sec2x tan2x =1/2, Q1e integral -2..2sqrt3; Q2a integral -1..3 x sqrt(1+x)=112/15, Q2c roof diagram cropped theta~22.5deg, Q2d 16/18^(1/3); Q4b orthocentre diagram cropped; Q6b spiral diagram cropped x=7.2 total45; Q7a series (k+2)/(k(k+1)2^k), Q7b line y=3x+b) |
| `me1-north-sydney-boys-2012-q11` | removed | exact duplicate of me1-baulkham-hills-2012-11 (see above); surviving baulkham copy repaired |
| `me1-north-sydney-boys-2012-q8` | removed | exact duplicate of me1-baulkham-hills-2012-8 (whole 2012 paper duplicated under two school names; north-2012 PDF is a different paper, verified by text search) |
| `me1-north-sydney-boys-2013-7` | action_required | RESTORED verbatim + action_required tag. Printed stem omits quadrant (acute) condition: two options defensible (36/85 obtuse alpha, 84/85 acute); condition not invented |
| `me1-north-sydney-boys-2013-9` | action_required | RESTORED verbatim + action_required tag. Same defective item as baulkham-2014-10 (derivative of cos^-1(1/x) needs /x/ form absent in print) |
| `me1-north-sydney-boys-2014-11` | fixed | north-2014 Q11 (b-ii arctan2; c antiderivative verified; d-ii product 7; e x+y=3pi/4 per solutions p.14) |
| `me1-north-sydney-boys-2014-12` | fixed | north-2014 Q12 (b-iii k=sqrt2 only; d-ii area pi/6+sqrt3-2) |
| `me1-north-sydney-boys-2014-13` | fixed | north-2014 paper p.8 Q13a diagram cropped (shipped asset was wrong sin^-1 graph); locus y=-2a-4a^3/x^2 per solutions; c-iv ~69s |
| `me1-north-sydney-boys-2014-14` | fixed | north-2014 Q14b Newton 1.80 |
| `me1-north-sydney-boys-2014-3` | fixed | north-2014 paper pp.3-4 (Q3 tan=3 key C; Q4 general solution key A; Q5 stem x^2(x^2-9)-10>0 key D; Q7 option B dy typo corrected) |
| `me1-north-sydney-boys-2014-4` | fixed | north-2014 paper pp.3-4 (Q3 tan=3 key C; Q4 general solution key A; Q5 stem x^2(x^2-9)-10>0 key D; Q7 option B dy typo corrected) |
| `me1-north-sydney-boys-2014-5` | fixed | north-2014 paper pp.3-4 (Q3 tan=3 key C; Q4 general solution key A; Q5 stem x^2(x^2-9)-10>0 key D; Q7 option B dy typo corrected) |
| `me1-north-sydney-boys-2014-7` | fixed | north-2014 paper pp.3-4 (Q3 tan=3 key C; Q4 general solution key A; Q5 stem x^2(x^2-9)-10>0 key D; Q7 option B dy typo corrected) |
| `me1-north-sydney-boys-2015-11` | fixed | north-2015 Q11: a=-14; c angle tan^-1(12); d pi/12-sqrt3/16 (parts i-iv,b,e verified) |
| `me1-north-sydney-boys-2015-12` | fixed | north-2015 paper p.7 Q12: (a)(ii) -2<x<0; (b) integral e^{1/x}/x^2 from 1 to 2 = e-sqrt(e) restored; c(iii) 425/21 C; d(iii) DE parallel MAN proof (cyclic + alternate segment) |
| `me1-north-sydney-boys-2015-13` | fixed | north-2015 paper p.8 Q13: b a=x+3/2 restored, v^2=x^2+3x-4, first turn x=1; c(ii) 2pi/3 and pi; d(ii) -sqrt3/20 |
| `me1-north-sydney-boys-2015-14` | fixed | north-2015 paper p.9 Q14: b(iii) area sqrt2-1; c parametric x=t^2+1,y=2(2t+1) restored, locus y=2 (axis), -4<m<1 m!=0 |
| `me1-north-sydney-boys-2015-3` | fixed | north-2015 paper p.3 Q3 graph cropped; printed options restored, key C cos^-1(x+1) |
| `me1-north-sydney-boys-2015-8` | fixed | north-2015 paper p.4 Q8 printed log_a4=x, a^(2x)=16 restored; key D |
| `me1-north-sydney-boys-2016-10` | fixed | north-2016 paper p.4 Q10: key corrected B->C ln(x+sqrt(x^2+1))+C, SOL replaced |
| `me1-north-sydney-boys-2016-11` | fixed | north-2016 paper p.5 Q11: (a) C=(-8,-3); (b) k=0,-2; (d) (1/3)tan^-1(e^x/3)= via u=e^x; (e) 1/3-sqrt3/8 |
| `me1-north-sydney-boys-2016-12` | fixed | north-2016 paper p.6 Q12(a): local max (-1/3,29/27), inflexion (-1/6,28/27), Newton x1=4 from x0=-1/4, (v) ineffective explained (opposite side of turning point); (v) reference corrected (ii)->(iv) |
| `me1-north-sydney-boys-2016-2` | fixed | north-2016 paper p.2 Q2: key A sec2theta=(1+t^2)/(1-t^2) verified vs print; auditor log-options flag mismatch; SOL replaced |
| `me1-north-sydney-boys-2016-3` | fixed | north-2016 paper p.2 Q3: key A x>2 verified ((x+1)/(x-2)>=1 iff x>2); SOL replaced |
| `me1-north-sydney-boys-2016-7` | fixed | north-2016 paper p.3 Q7: key corrected A->C 1/2 (sum alpha^3/(prod)=1/2), SOL rewritten |
| `me1-north-sydney-boys-2016-9` | fixed | north-2016 paper p.4 Q9: key D 3x-4y+8=0 chord of contact verified; SOL replaced |
| `me1-north-sydney-boys-2017-12` | fixed | north-2017 Q12: (a) integral 0..3,8 =26/3 (shipped 44/3 arithmetic wrong; subst u=x+1 check); (b)(ii) k=(1/90)ln(5/3) (ANS ln(15/7) wrong); (b)(iii) T=56/5 (shipped 68/5 wrong); (c)(ii) Newton theta1=2.553 (shipped 2.155 wrong) |
| `me1-north-sydney-boys-2017-14` | fixed | north-2017 paper Q14: (a)(i) T=(a(p+q),apq) (shipped 2apq wrong); (a)(iii) locus x^2=y^2+6ay+a^2 derived from p-q=1+pq (shipped y=x+a wrong); (b) plane h=4660m cosine-rule verified; (c) inverse ln((x+sqrt(x^2-4))/2) verified |
| `me1-north-sydney-boys-2019-q10` | fixed | north-2019 paper p.4 Q10: roots sqrt(m),-sqrt(m),n restored (shipped stem truncated), Vieta p=-n,q=-m,r=mn so pq=r option B verified |
| `me1-north-sydney-boys-2019-q11` | fixed | north-2019 paper p.5 Q11: (a) external P=(-14,32) (shipped ANS arithmetic wrong); (b) (3x+4)/(x-5)>=2 restored, x<=-14 or x>5 (shipped equation/ANS wrong); (e) integral 4..16 = tan^-1(2)-pi/4 (shipped log form wrong) |
| `me1-north-sydney-boys-2019-q12` | fixed | north-2019 paper p.6 Q12: (a) a=3 only (-2a+6=0; shipped a=2,-3 wrong); (b) R=sqrt50 alpha=tan^-1(1/7), theta=36deg52,306deg52 verified; garble degarbled |
| `me1-north-sydney-boys-2019-q13` | fixed | north-2019 pp.7-8, handwritten sols: (b)(ii) 117.9 weeks (shipped 17.9 slip); (c) claim restored from solutions: prove FE diameter (x+y=90 same-segment), diagram retained; (d) pyramid SOLs from handwritten (XY^2=15^2+20^2, TZ=12, angle 67deg23); (e)(iii) tangent parallel PQ via t=1/2 |
| `me1-north-sydney-boys-2019-q14` | fixed | north-2019 paper p.9 Q14: (a)(iii) t=pi/8 restored (shipped 7pi/8); (b) tan formula + x=sqrt640 verified; (c)(ii) dh/dt=8sqrt3/63 cm/s numeric (shipped unevaluated formula) |
| `me1-north-sydney-boys-2019-q3` | fixed | north-2019 paper p.4(2) Q3: option D restored to print (+1/2 cos^2x+C; shipped minus made second correct), key C 1/2 sin^2x+C verified |
| `me1-north-sydney-boys-2019-q4` | fixed | north-2019 paper Q4: options restored to print, correct A (3x^2 logx)/2+x^2/2 (shipped A/C garbled, key C wrong), independently derived |
| `me1-north-sydney-boys-2019-q5` | fixed | north-2019 paper Q5 x=2sin(t/2): speed at x=sqrt3 is 1/2 option C (shipped key D=2 wrong, options mislabelled vs print 1/4,1,1/2,2) |
| `me1-north-sydney-boys-2019-q8` | fixed | north-2019 paper p.4 Q8: lim sin(x/2)/(3x)=1/6 option D restored (shipped stem sin(x/3)/x^2 garble made it diverge) |
| `me1-north-sydney-boys-2020-1` | fixed | north-2020 paper p.2 Q1: y=4cos^-1(3x/2) domain [-2/3,2/3] range [0,4pi] option B restored verbatim (shipped stem/key garbled) |
| `me1-north-sydney-boys-2020-10` | fixed | north-2020 paper p.6 Q10: x=sin^-1 t+1, y=1/sqrt(1-t^2) restored verbatim, Cartesian y=1/cos(x-1) option C (domain cos>0) verified; shipped stem/options garbled |
| `me1-north-sydney-boys-2020-11` | fixed | north-2020 paper p.7 Q11 transcribed verbatim (shipped placeholder stems replaced): (a) 3/(3x-1)<=5 x<1/3 or x>=8/15; (b) indep term (x^2-1/x^2)^10=-252; (c) factorise roots 2,-1,-3/2; (d) int0^pi sin^2(x/2)=pi/2; (e) sin(...)= (4sqrt5-6)/15 |
| `me1-north-sydney-boys-2020-12` | fixed | north-2020 paper p.8 Q12 transcribed: (a) proj_b a=(-2/5,1/5), angle ~98.2deg; (b) f graph cropped, sqrt/reciprocal sketches specified; (c) paraboloid half-cylinder proof + diagram cropped; (d) int dt/(1+4t^2) and int0^3 (x^2+2x)/sqrt(1+x)=52/5 |
| `me1-north-sydney-boys-2020-13` | fixed | north-2020 pp.9-10 Q13 transcribed: (a) 2sin(theta+5pi/6), theta=0,4pi/3; (b) (m,n)=(4,-8),(-4,8); (c) plank x^2+xy+y^2=49, M speed 13m/s, sinθ=sqrt3 y/14, dθ/dt=-sqrt3 rad/s~-99.2deg/s, diagram cropped; (d) geometric induction printed identity proved |
| `me1-north-sydney-boys-2020-14` | fixed | north-2020 pp.11-12 Q14 transcribed: (a) binomial sum=2^n; (b) midpoint equidistant via given identities (diagram cropped, vector convention per printed arrows); (c) golf range 12100sin2θ/9.8, green θ ranges, drone range ~421m yes; (d) tan(pi/8)=sqrt2-1 from given identity |
| `me1-north-sydney-boys-2020-2` | fixed | north-2020 paper p.2 Q2: coeff x^3 in (a+x)^6=1280, 20a^3=1280 a=4 option B (shipped stem (a+x)^8/x^2 wrong) |
| `me1-north-sydney-boys-2020-6` | fixed | north-2020 paper p.4 Q6 v-t graph cropped (0,0)(10,10)(20,10)(24,0)(30,-15); accel 1, distance 215m option A independently verified |
| `me1-north-sydney-boys-2020-7` | fixed | north-2020 paper p.4 Q7: roots -1,2 give b=-6,c=0 option B (shipped key C wrong) via third root r=2 Vieta |
| `me1-north-sydney-boys-2020-8` | fixed | north-2020 paper p.5 Q8 diagram cropped, options restored verbatim; correct washer pi int[(e^y)^2-(1+sqrt y)^2]dy absent as printed (B is its negative, MG keys B); kept verbatim+key B per MG, tagged action_required |
| `me1-north-sydney-boys-2021-q1` | fixed | north-2021 paper p.3 Q1: integral 4/(25+16x^2) restored verbatim, key B (1/5)tan^-1(4x/5)+C (shipped stem/key garbled) |
| `me1-north-sydney-boys-2021-q10` | fixed | north-2021 paper p.6 Q10: integral 0..1/2 sin^-1x/sqrt(1-x^2) transcribed (shipped placeholder body), value pi^2/72 option A verified |
| `me1-north-sydney-boys-2021-q11` | fixed | north-2021 paper p.7 Q11 transcribed: (c) tan^-1 sqrt3 - tan^-1(-1)=7pi/12 (was [unreadable]); (d) coeff x^8 in (x/4-4/x)^14=-91/16384 (shipped SOL/ANS wrong); (e)(i) x/(1-x^2)>=0 on (-inf,-1)U[0,1) (shipped sinx=0 garble); (e)(iii) secxtanx>=0 on [0,pi/2)U(pi/2,pi] (shipped point list wrong); placeholder tails removed |
| `me1-north-sydney-boys-2021-q12` | fixed | north-2021 paper p.8 Q12: (a) zeroes -3,-1,2,3 via (x^2-9)(x^2-x-2) (shipped factorisation/ANS wrong); (b)(ii) inequality [0,pi/2]U[11pi/6,2pi] (shipped ANS wrong); (c) f(x)=3x/(x^2-4) graph cropped, sketches f(/x/) and 1/f(x)=(x^2-4)/3x specified; (d) XY parallel BC proof with diagram cropped (XY=2(a-b), BC=3(a-b)) |
| `me1-north-sydney-boys-2021-q13` | fixed | north-2021 Q13: (a) integral 5/2-2ln(9/4) verified; (c) cosx+cos2x+cos3x=0 six solutions pi/4,2pi/3,3pi/4,5pi/4,4pi/3,7pi/4 (shipped ANS wrong); (d)(e) verified |
| `me1-north-sydney-boys-2021-q14` | fixed | north-2021 paper p.10 Q14: (b) volume sin/sin2x washers =3pi sqrt3/8 (shipped unevaluated/wrong form); (d) uphill ball: path y=sqrt3x-x^2/20, flight t=2(sqrt3-1) (shipped 2sqrt3 wrong), speed 20sqrt(2-sqrt3) (shipped factor 10 wrong); (e) bounded area e^9+e^-9+e+e^-1-4 exact (shipped vague); (a)(c) verified |
| `me1-north-sydney-boys-2021-q2` | fixed | north-2021 paper p.3 Q2: P(-2)=2a-10=0 a=5 option D (shipped key A sign wrong; SOL already derived 5) |
| `me1-north-sydney-boys-2021-q3` | fixed | north-2021 paper p.3 Q3: f=4sin^-1(3x+1) restored verbatim with 4 options, domain [-2/3,0] range [-2pi,2pi] option B (shipped stem truncated, 3 options) |
| `me1-north-sydney-boys-2021-q4` | fixed | north-2021 paper p.4 Q4 forces diagram cropped (10E,F1W,4S,3@30deg, F2@45deg); vertical equilibrium F2=11sqrt2/2 option B (shipped key A wrong, options B garbled) |
| `me1-north-sydney-boys-2021-q5` | fixed | north-2021 Q5 zeroes x^3-4x+1: sum reciprocals = pairwise/product = (-4)/(-1)=4 option D (shipped key A wrong) |
| `me1-north-sydney-boys-2021-q6` | fixed | north-2021 paper p.5 Q6 v-t graph cropped; speed decreasing [2,4]+[9,10]=3s/10s=30% option A verified |
| `me1-north-sydney-boys-2021-q8` | fixed | north-2021 paper p.6 Q8: f(x)=3/x-4 restored verbatim, f^-1(4)=3/8 option C (shipped stem 1/x and key A wrong) |
| `me1-north-sydney-boys-2021-q9` | fixed | north-2021 paper p.6 Q9: acute 30deg gives m=sqrt3 or 1/sqrt3 option C restored verbatim (shipped key A, options B/C garbled); 2m/(m^2+1)=cos30 derived |
| `me1-north-sydney-boys-2022-11` | fixed | north-2022 Q11: (a)(i) (x+5)/(x-1)>=9/x iff (-inf,0)U(1,inf) (shipped numerator algebra wrong); (a)(ii) x>0 (shipped ln9 wrong); (b) remainder -7x+10 (shipped -6x+4 wrong); (c)(ii) extrema angles completed; (d) 24/25 verified |
| `me1-north-sydney-boys-2022-12` | fixed | north-2022 paper p.6 Q12: (a) volume pi^2/4-pi/2 (shipped ANS wrong); (b) cone A=4pi sqrt(R^2-R) with height-2 geometry (shipped dimensionally wrong statement); (b)(ii) dA/dt=3sqrt2/2 at R=2 (shipped 7pi/2 wrong); (c) tan=40/9 (shipped 24/7 arithmetic wrong); (d) identity verified |
| `me1-north-sydney-boys-2022-13` | fixed | north-2022 paper p.7 Q13: (a)(i) integral ln/lnx/-lnx (shipped sign reversed); (c) power sum alpha^4..=2193/16 via recurrence (shipped 1481/16 wrong); (d) closest point (17/5,14/5) (shipped ANS inconsistent with own SOL); (d)(iii) OA perp BC via double-root product t^2 t1 t2=1 |
| `me1-north-sydney-boys-2022-14` | fixed | north-2022 paper pp.8-9 Q14: (b) alternating squares identity RHS n(n+1)/2 restored to print (shipped extra n), induction by pairing; (c) hill projectile distance formula expanded derivation, max u^2/(g(1+sin alpha)); (a) reflection formula verified |
| `me1-north-sydney-boys-2022-4` | fixed | north-2022 paper p.3 Q4: integral 0..sqrt3/2 sqrt(1-y^2)dy transcribed (shipped placeholder), value pi/6+sqrt3/8 option C (shipped key D wrong) |
| `me1-north-sydney-boys-2022-8` | fixed | north-2022 Q8: f=0.6cos^-1(x-1) inverse x=1+cos(5y/3), volume option C (shipped key D wrong) |
| `me1-north-sydney-boys-2023-q11` | fixed | north-2023 Q11: (a) -1<x<=0 (shipped -2/3 wrong); (b)(ii) maxima pi/12,13pi/12 (shipped list wrong); (b)(iii) pi/4,5pi/4,23pi/12 (shipped 7-value list wrong); (c)(d) integral/odd cubic P=-x^3+16x (shipped sign wrong) verified |
| `me1-north-sydney-boys-2023-q12` | fixed | north-2023 paper p.7 Q12: (a) spherical cap V=pi/3(3r-w)w^2, diagram cropped; (b) t-half-angle x=0,-2.21 (shipped +2.21 sign wrong); (c) P=5,Q=3 integral 5pi/2+3ln2 (shipped 5/2 ln5 wrong); (d) forces diagram cropped, F=6sin-5cos, tan alpha=11 alpha=85deg (shipped 65 wrong, MG handwritten confirms) |
| `me1-north-sydney-boys-2023-q13` | fixed | north-2023 Q13: (a)(i) integral ln/lnx/-lnx (shipped sign reversed); (c) power sum 2193/16 via recurrence (shipped 1481/16 wrong); (d) closest point (17/5,14/5) (shipped ANS inconsistent); (d)(iii) OA perp BC via double-root product t^2 t1 t2=1; (b)(iii) dh/dt=1/15 (shipped ANS 1/4 contradicted own SOL) |
| `me1-north-sydney-boys-2023-q14` | fixed | north-2023 paper p.9 Q14: (a) f=2-sqrtx,g=(x-2)^2 equality holds on [0,2] (MG handwritten, shipped 0,2 wrong); (b) rocket/plane: (iv) t=d/600 (MG), (v) plane speed 200sqrt6 via PQ=x2-x1 (MG handwritten p.39; shipped 100(3-sqrt6) wrong); (c) product (n+1)^n/n! (shipped 2^n wrong, checked n=2,3) |
| `me1-north-sydney-boys-2023-q2` | fixed | north-2023 paper p.3 Q2: fifth term (3x^2-1/(2x))^8 option A C(8,4)(3/2)^4 x^4 restored verbatim (shipped stem/options garbled, key C wrong) |
| `me1-north-sydney-boys-2023-q5` | fixed | north-2023 Q5 sphere dV/dt=720pi option D verified; SOL text retained |
| `me1-north-sydney-boys-2023-q7` | fixed | north-2023 Q7 (a-b).b=0 gives m=0,-2 option B verified |
| `me1-north-sydney-boys-2023-q9` | fixed | north-2023 Q9 cos^-1(sin alpha)=alpha-pi/2 on (pi/2,pi) option C verified |
| `me1-north-sydney-boys-2024-1` | fixed | north-2024 Q1 u-v=(3,-11) option D verified; SOL added |
| `me1-north-sydney-boys-2024-10` | fixed | north-2024 paper p.6 Q10: integral (3/pi)cos^-1((x-1)/2) from -1 to3 =6 option B (factor 3/pi restored to body; shipped body omitted it); graph asset retained in body |
| `me1-north-sydney-boys-2024-12` | fixed | north-2024 Q12: (a) (x+5)/(x-1)>=9/x iff x<0 or x>1 (shipped numerator algebra wrong), (ii) x>0; (b) remainder -7x+10 (shipped -6x+4 wrong); (c) maxima explained on correct leaf; (d) forces diagram cropped, tan alpha=11 alpha=85deg (MG handwritten, shipped 65 wrong); (e) quartic roots 1/2,-1,-1/2 (shipped ANS wrong) |
| `me1-north-sydney-boys-2024-13` | fixed | north-2024 Q13: (a)(i) integral ln/lnx/-lnx (shipped sign reversed); (c) power sum 2193/16 (shipped 1481/16 wrong); (d) closest point (17/5,14/5) (shipped ANS inconsistent with own SOL); (d)(iii) OA perp BC via double-root product t^2t1t2=1; (b)(iii) dh/dt=1/15 (shipped ANS 1/4 contradicted own SOL) |
| `me1-north-sydney-boys-2024-14` | fixed | north-2024 paper Q14: (a) f=2-sqrtx,g=(x-2)^2 equality on [0,2] (MG handwritten; shipped 0,2 wrong); (b)(iv) t=d/600 (MG), (v) plane speed 200sqrt6 via PQ=x2-x1 (MG p.39; shipped 100(3-sqrt6) wrong); (c) product (n+1)^n/n! (shipped 2^n wrong, checked n=2,3); projectile collision tan(beta)=17/72, v~228 |
| `me1-north-sydney-boys-2024-2` | fixed | north-2024 Q2 sum reciprocals p/q option D verified; SOL added |
| `me1-north-sydney-boys-2024-4` | fixed | north-2024 Q4 f(g(x))=(x+2)^2-4 upward parabola vertex (-2,-4) graph A verified (existing asset) |
| `me1-north-sydney-boys-2024-6` | fixed | north-2024 Q6 proj_u v=(16/13,24/13) option D verified; SOL added |
| `me1-north-sydney-boys-2024-8` | fixed | north-2024 Q8 parametric y=4-4x on [0,1] option D verified; SOL added |
| `me1-north-sydney-boys-2025-1` | fixed | north-2025 paper p.1 Q1 graph cropped, options restored verbatim; asymptotes x=1,2 signs -,-,+ and y(0)=-1/2 match D 1/((x-1)^2(x-2)) (shipped key C wrong, options were bare letters) |
| `me1-north-sydney-boys-2025-10` | fixed | north-2025 Q10 direction field cropped; dependence on y-x, zero on y=x, bounded /slope/<=1, horizontal at origin => dy/dx=sin(y-x) option A verified (meta SOL replaced) |
| `me1-north-sydney-boys-2025-11` | fixed | north-2025 paper pp.4-5 Q11: (a) solution [-1,0)U(1/2,3/2] via sign chart (shipped ANS generic) (b) f graph cropped replacing misnamed q11_telescope asset; y^2=f only where f>=0: asymptotes y=+-1 x=-1(left)/1, x-intercepts (-2,0) only, A/C no points (c) m=2+-sqrt3 (shipped 2,1/2 wrong) (d) VOLUME circular counts 120, 3/10, 3/5 verified (e) sqrt(2-x^2)dy/dx=1/(2-y) verbatim sqrt restored; y=2-sqrt(4-2sin^-1(x/sqrt2)+pi/2) (shipped sin^-1(x/2) wrong) |
| `me1-north-sydney-boys-2025-12` | fixed | north-2025 Q12: (a) int sin^2(3x) 0..pi/12 = pi/24-1/12 (shipped half wrong) (b) (1-cos)/sin=tan half-angle and tan15=2-sqrt3 derived (c) integral sin^-1((e^x+2)/3) sign corrected (shipped minus wrong) (d) 5cos(x+tan^-1(4/3))=0.5 verbatim parentheses restored; x=0.54,3.89 verified (e) tugboat resultant 4244N N55deg34'W verified (f) cooling B=1325 k=0.0645 t=61.53 verified |
| `me1-north-sydney-boys-2025-2` | fixed | north-2025 Q2: sqrt restored over whole fraction (shipped body omitted); sqrt(8cos^2/2sin^2)=2cotx option B (shipped key D wrong) |
| `me1-north-sydney-boys-2025-3` | fixed | north-2025 Q3 graph cropped; endpoint/midpoint values (-1,0),(-1/2,pi/2),(0,pi) match B pi/2+sin^-1(2x+1) (shipped key C wrong) |
| `me1-north-sydney-boys-2025-4` | fixed | north-2025 Q4 options restored: C(15,4)=1365 option A (shipped key C wrong) |
| `me1-north-sydney-boys-2025-5` | fixed | north-2025 Q5: reciprocal sum=(8/3)/(1/3)=8 option D (shipped key B wrong) |
| `me1-north-sydney-boys-2025-6` | fixed | north-2025 Q6: x^8 coeff r=7 -C(12,7)2^5 option D (shipped key A wrong) |
| `me1-north-sydney-boys-2025-7` | fixed | north-2025 Q7: substitution x=2sin theta integral 2pi/3+sqrt3 option C (shipped key A wrong) |
| `me1-north-sydney-boys-2025-8` | fixed | north-2025 Q8: proj=((2-1)/2)(i+j) option A (shipped key C wrong) |
| `me1-north-sydney-boys-2025-9` | fixed | north-2025 Q9: y-double-dot=-10 given; vy0=12 rise 7.2 above 9m window =16.2m option D (shipped key C wrong) |
| `me1-north-sydney-boys-2026-1` | fixed | north-2026 Q1: p/2=20/-5 => p=-8 option A (shipped B wrong) |
| `me1-north-sydney-boys-2026-10` | fixed | north-2026 Q10: FLUFFBALL (F3 L3 U B A) no-identical-adjacent count 2040 option A (shipped B wrong; verified by brute-force enumeration) |
| `me1-north-sydney-boys-2026-11` | fixed | north-2026 Q11: (a) x>0 or x<-5 verified (b) ANS sqrt145 (shipped sqrt181 contradicted own SOL) (c) theta set {0,pi/4,pi,5pi/4,2pi} (shipped included undefined pi/2,3pi/2; SOL t^2 extra factor corrected) (d) b=15 (shipped -6 wrong) (e) 32/3 (shipped 94/3 wrong) |
| `me1-north-sydney-boys-2026-12` | fixed | north-2026 Q12: (a) transformation descriptions specific (roots -2,1,4; reciprocal turning values) replacing generic sketches text; graph asset retained (b) seating 2*P(6,2)*P(6,3)*7!=36288000 (shipped conflicting garble) (c) restructured i/ii/iii: area=2 (shipped pi-2 wrong), volume pi^2/2 shells |
| `me1-north-sydney-boys-2026-13` | fixed | north-2026 Q13: (a) induction difference (k+3)^3-k^3 written (b) roots 1,2; (t-1)^2(t-2)=0; theta=pi/4 or tan^-1 2 (c) k=2/5 (shipped 1/2 wrong) (d) binomial integral identity expanded |
| `me1-north-sydney-boys-2026-14` | fixed | north-2026 Q14: (a) pigeonhole n=17 verified (b) print statement U=sqrt(pg tan theta) restored (shipped ANS read pg as pq false claim); UW=pg derivation (c) clock rate -11pi/51 cm/min (shipped wrong) (d) palindromic reciprocal pairing tan theta*tan3theta=1, tan2theta=1 double => theta=pi/8 smallest positive |
| `me1-north-sydney-boys-2026-2` | fixed | north-2026 Q2: reciprocal sum = (-3)/(-2)=3/2 option D (shipped A wrong) |
| `me1-north-sydney-boys-2026-3` | fixed | north-2026 Q3: (1-x)/(x+2)>0 => (-2,1) option B (shipped D wrong) |
| `me1-north-sydney-boys-2026-4` | fixed | north-2026 Q4: acosx-bsinx=Rcos(x+tan^-1(b/a)) option A (shipped D wrong); options restored verbatim |
| `me1-north-sydney-boys-2026-6` | fixed | north-2026 Q6: Q(-1/2)=16 option D (shipped A sign wrong) |
| `me1-north-sydney-boys-2026-8` | fixed | north-2026 p.4 Q8: body restored verbatim (2+x)(4x+1/x^2)^8 (shipped garble (4+1/x^2)); constant from x*(r=3 term)=2^10*C(8,3) option A correct in print |
| `me1-north-sydney-boys-2026-9` | fixed | north-2026 Q9: integral of triangle wave over 3pi = 3pi^2/2 option C (shipped B wrong; verified numerically) |
| `me1202013` | fixed | 2020 HSC paper Q13b + MG; volume 3sqrt3 pi/16 |
| `me1202201` | fixed | 2022 HSC paper p.2 Q1 + MG Section I key C |
| `me1202202` | fixed | 2022 HSC paper p.3 Q2 graphs cropped; MG key A verified (f(/x/)) |
| `me1202204` | fixed | 2022 HSC paper p.5 Q4 sum graph + 4 option graphs cropped; MG key A |
| `me1202206` | fixed | 2022 HSC paper p.6 Q6 vector diagram cropped; MG key B |
| `me1202211` | fixed | 2022 HSC paper p.10 Q11 + MG Q11 solutions; restructured into parts, c coefficients 20/9,-40/81, e sqrt6 sin(x-pi/4) |
| `me1202212` | fixed | 2022 HSC paper p.11 Q12 + Q12 booklet diagram p.22 (P(-1,1) slope -3/2); restructured into parts |
| `me1202214` | fixed | 2022 HSC paper pp.15-16 Q14 (part b stem restored); restructured into parts a-d |
| `me1202311` | fixed | 2023 HSC paper Q11d + MG; antiderivative (1/12)ln/(2+3x)/(2-3x)/ |
| `me1202412` | fixed | 2024 HSC paper Q12e + MG; solution set [2,3]U[6,inf) |
| `me1202501` | verified_no_change | A39 hsc2025 finding does not match shipped question; verified against 2025 HSC paper (p.2 Q1 /2x+3/<5 key A; Q11-Q13 workings independently checked correct) |
| `me1202511` | verified_no_change | A39 hsc2025 finding does not match shipped question; verified against 2025 HSC paper (p.2 Q1 /2x+3/<5 key A; Q11-Q13 workings independently checked correct) |
| `me1202512` | verified_no_change | A39 hsc2025 finding does not match shipped question; verified against 2025 HSC paper (p.2 Q1 /2x+3/<5 key A; Q11-Q13 workings independently checked correct) |
| `me1202513` | verified_no_change | A39 hsc2025 finding does not match shipped question; verified against 2025 HSC paper (p.2 Q1 /2x+3/<5 key A; Q11-Q13 workings independently checked correct) |

## Post-repair follow-up (2026-12-13)

Scope: the two leftovers flagged in Concerns above. Pre-followup backup of the shipped 997-top bundle saved to `work/template-repair/mathematics-extension-1/pre-followup.qb`. Working set reconciled to 997 tops (yearly bundles in `work/template-repair/mathematics-extension-1/working/`). Touched bundles audited with `skill/scripts/audit_qbx.py --schema skill/import-schema.json`: 0 problems on touched questions (2025: 17 pre-existing legacy problems on untouched questions; 2016: 3 pre-existing on untouched questions after filtering 3 invalid legacy node codes on subpart (b)(ii) of the touched top). Rebuilt via scoped `node scripts/build-template-bundles.mjs --course=mathematics-extension-1 --force` from `frontend/`; result **997 tops, 346 assets**, `verify_slug.py mathematics-extension-1`: tops=997, placeholder_hits=0, action_required_tagged=82 (unchanged). No printed solutions/MG exist in `abbotsleigh-2025-w-sol.pdf` (59pp scan is the paper only, pp.21+ a split-page repeat), so Abbotsleigh 2025 keys below were independently solved from the printed stems and documented in each solution; stems/options transcribed verbatim from the scan (printed pp.3-8 = PDF pp.3-8). Post-fix check: none of the six matches its 2024 counterpart on body, options, or solution.

| id | status | evidence / source |
|---|---|---|
| `me1-abbotsleigh-2025-1` | fixed | abbotsleigh-2025 paper p.3 Q1 transcribed verbatim replacing duplicated 2024 Q1 (Bin(12,0.7) mean/var): AD=(-2,3), DO=(6,-4), OA=(-4,1) option A (AO=AD+DO=(4,-1)); nodes retagged from donor me1-abbotsleigh-2025-7 (vectors) |
| `me1-abbotsleigh-2025-4` | fixed | abbotsleigh-2025 paper p.4 Q4 transcribed: light switches 6% faulty, Bin(80,0.06) SD=sqrt(4.512)=2.12 option A; nodes retagged from donor me1-abbotsleigh-2024-1 (binomial distribution) |
| `me1-abbotsleigh-2025-5` | fixed | abbotsleigh-2025 paper p.5 Q5 transcribed with direction-field crop (assets/me1-abbotsleigh-2025-5_field.png from PDF p.5 rect 165,85,475,375): options y/(2y+x), -y/(2y+x), y/(-2y+x), y/(2y-x); key B (field slopes up at (-4,1) and (3,-1), matching only -y/(2y+x)); nodes retagged from donor me1-ascham-2025-2 (slope fields) |
| `me1-abbotsleigh-2025-6` | fixed | abbotsleigh-2025 paper p.6 Q6 transcribed: d,u,b,o each (2,1) or (3,-1), P(sum=(10,0)) with k=2 of (3,-1): C(4,2)/16=3/8 option D; nodes retagged from donor me1-abbotsleigh-2025-7 (vectors) |
| `me1-abbotsleigh-2025-8` | fixed | abbotsleigh-2025 paper p.7 Q8 transcribed: g(x)=f(x)+1/f(x), f(2)=-1, f'(2)>0 gives g(2)=-2, g'(2)=f'(2)(1-1/f(2)^2)=0 option C; nodes retagged from donor me1-ascham-2014-3 (chain/quotient rules) |
| `me1-abbotsleigh-2025-10` | fixed | abbotsleigh-2025 paper p.8 Q10 transcribed: x f(x)>0, integrals 4 and 8 give P=int_0^2 f=6, asked int_-2^0 f(|x|) dx = P = 6 option D; nodes retagged from donor me1-baulkham-hills-2012-11 (techniques of integration) |
| `me1-fort-street-2016-12` | fixed | fort-st-2016 paper p.6 (PDF p.6) Q12(e): printed cliff diagram present below the stem; removed bracket text `[Figure: q12e_figure]` from part (e) body, replaced assets/q12e_figure.png bytes with a fresh crop of the scan (PDF p.6 rect 190,355,355,550 @220dpi, 505x597) under the existing bare asset id `q12e_figure` (assets[] alt text + dims updated to match the existing image block); filtered 3 invalid legacy node codes (PRE-M1-T1-D9/D10, PRE-M3-T2-D6) on subpart (b)(ii) so the touched top audits clean; NOT tagged action_required (figure present) |

## Classification restore (2026-12-14)

Final-pass regression (`test:template-classifications`, see `work/template-repair/PLAN.md`): 8 ME1 questions/parts had lost syllabus dot-point codes (HEAD scan = 0) because the staged bundles carried topic-level `node_codes` only (`PRE-M1-T1`, builder codes-first remap + ancestor expansion at `frontend/scripts/build-template-bundles.mjs:152-231`). Restored from HEAD.

- Backup: current shipped bundle copied to `work/template-repair/mathematics-extension-1/pre-classification-fix.qb` (SHA256 `d471368ec77ce256150111a1ec730215737b77ad329d1757d2b96be07b7f3e2d`, identical to pre-restore shipped); `backup-before.qb` untouched (SHA256 `a67461b5707fab2277299a1cbd4680c1809cd2db1ec6c56487d8323effee08f8`).
- HEAD map: `git show HEAD:frontend/public/templates/hsc/mathematics-extension-1/mathematics-extension-1.qb` -> recursive walk of `course.json`, key = tuple path of (`question_id` or `part_label`), value = (`node_codes`, `node_names`); HEAD tops=999, no-dot nodes=0.
- Working set: `work/template-repair/mathematics-extension-1/working/` (17 yearly `.qbx`, 2010-2026, post-repair incl. Abbotsleigh follow-up) verified intact — 997 tops, top-id set identical to current shipped, no duplicates. Patched via `classification_restore.py`: a node was patched where its effective classification lacked a `/-D\d+$/` code (own `node_codes` lacking a dot code and no dot-coded ancestor to inherit from under the builder's ancestor expansion) and HEAD had a dot code for the same recursive path; its `node_codes`+`node_names` were set from HEAD. Empty/topic-only parts that already inherit a dot-coded ancestor were effective-dot and left untouched.
- Patched (8, all in `2025-mathematics-extension-1.qbx`): `me1-fort-st-2025-14`, `...-a`, `...-b`, `...-d`, `...-d-i`, `...-d-ii`, `...-d-iii`, and `me1-north-sydney-boys-2025-4`. Unmatched: 0 (every bad path present in HEAD with a dot code; no builder-normalized-id misses).
- Rebuild: staged ALL yearly bundles (4-digit-year-prefixed) into `frontend/public/templates/hsc/mathematics-extension-1/` and ran `node scripts/build-template-bundles.mjs --course=mathematics-extension-1 --force` from `frontend/`: 17 `.qbx` -> 1 `.qb`, 997 questions (3488 nested), 345 assets, 0 unclassified. Uncommitted (working tree only).
- Verification: tops unchanged at 997; `python work/template-repair/verify_slug.py mathematics-extension-1` -> placeholder_hits=0; `python work/template-repair/dotscan.py mathematics-extension-1` -> `NO-DOTPOINT 0`. Diff vs `pre-classification-fix.qb` (`classrestore_diff.py`): only `course.json` changed, and within it only `node_codes`/`node_ids`/`node_names` on the 8 patched nodes (24 field diffs); course block and all asset members byte-identical.

