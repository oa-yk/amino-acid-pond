"""Hold the derived conditions against published experiments.

Every input that is not measured is marked SET and scanned over a range, so it is visible
whether an assumed value is what makes the agreement.
"""
import json, math
import numpy as np
from scipy.integrate import solve_ivp
from theory import k_h, K_eq, DH_LOW, DH_HIGH, PH10_FACTOR, Xn_from_lambda

out = {}

# ---------- A/B: reversible condensation in a drying film ----------
# bonds per residue p:  dp/dt = k_h(T) * f_pH * ( K c (1-p)^2 - a_w p )
def dry_phase(T, hours, c, a_w, f_pH, dH, p0=0.0):
    kh = k_h(T, f_pH); K = K_eq(T, dH=dH)
    f = lambda t, p: kh * (K * c * (1 - p) ** 2 - a_w * p)
    sol = solve_ivp(f, (0, hours * 3600), [p0], rtol=1e-8, atol=1e-12)
    p = float(sol.y[0, -1])
    lam = K * c / a_w
    return {"p": p, "Xn": 1 / (1 - p), "oligomer_mass_frac": 1 - (1 - p) ** 2,
            "lambda_eq": lam, "Xn_eq_ceiling": Xn_from_lambda(lam),
            "frac_mass_ge12_eq": None}

def mass_frac_ge(p, n):
    # Flory weight distribution w_k = k (1-p)^2 p^(k-1); sum_{k>=n} = p^(n-1) (n - (n-1) p)
    return p ** (n - 1) * (n - (n - 1) * p)

print("=== A. Rodriguez-Garcia 2015: Gly, pH 9.8, NaCl, 130 C, one 15 h dry step ===")
print("observed: ~50% of Gly in soluble oligomers, soluble up to Gly12, >20-mers in precipitate")
rowsA = []
for c in (5.0, 20.0):                 # SET local Gly concentration in the dried film, M
    for a_w in (2e-3, 1e-2):          # SET water activity of the hot film (oven air ~0.5% RH at 130 C)
        for f_pH in (1.0, PH10_FACTOR):
            for dH in (DH_LOW, DH_HIGH):
                r = dry_phase(130, 15, c, a_w, f_pH, dH)
                p_eq = 1 - 1 / r["Xn_eq_ceiling"]
                r.update(c=c, a_w=a_w, f_pH=f_pH, dH=dH,
                         eq_mass_ge12=mass_frac_ge(p_eq, 12), eq_mass_ge20=mass_frac_ge(p_eq, 20))
                rowsA.append(r)
                print(f"c={c:4.0f}M a_w={a_w:.0e} pHx{f_pH:.0f} dH={dH/1e3:4.1f}: after 15h p={r['p']:.3f} "
                      f"oligomer mass {r['oligomer_mass_frac']*100:5.1f}%  Xn={r['Xn']:.2f} | "
                      f"equilibrium ceiling Xn={r['Xn_eq_ceiling']:.1f} (mass>=12: {r['eq_mass_ge12']*100:.0f}%)")
out["A_rodriguez_garcia"] = rowsA

print("\n=== B. Forsythe 2015: Gly alone, 4 cycles of 18 h dry at 85 C (pH ~3) ===")
print("observed: no peptide detected by MS")
rowsB = []
for c in (5.0, 20.0):
    for f_pH in (1.0, 6.0):           # SET acid speed-up (scission is faster at pH 3 than 7; size not measured here)
        r = dry_phase(85, 4 * 18, c, 5e-3, f_pH, DH_HIGH)
        r.update(c=c, f_pH=f_pH)
        rowsB.append(r)
        print(f"c={c:4.0f}M pHx{f_pH:.0f}: p after 72 h dry = {r['p']:.2e}  -> ~{r['oligomer_mass_frac']*100:.2f}% of Gly in dimers")
out["B_forsythe_gly_only"] = rowsB

print("\n=== C. Imai 1999: 0.1 M Gly in liquid water, 225 C (Gly alone) ===")
print("observed: Gly2, Gly3 (+DKP); no Gly4.  With Cu2+, pH 2.5, 250 C: Gly4 and Gly6")
rowsC = []
for dH in (DH_LOW, DH_HIGH):
    for T in (225, 250):
        lam = K_eq(T, dH=dH) * 0.1 / 1.0
        p = 1 - 1 / Xn_from_lambda(lam)
        w = {n: n * (1 - p) ** 2 * p ** (n - 1) for n in (2, 3, 4, 6)}
        rowsC.append({"T": T, "dH": dH, "lambda": lam, "p": p, "mass_frac": w})
        print(f"T={T} dH={dH/1e3:4.1f}: equilibrium mass fraction Gly2 {w[2]:.1e}, Gly3 {w[3]:.1e}, "
              f"Gly4 {w[4]:.1e}, Gly6 {w[6]:.1e}")
out["C_imai"] = rowsC

# ---------- D: one-shot activated monomers (CDI -> NCA) in solution ----------
# a: activated monomer, n_L: chains with a free amine. Dimensionless time tau = k_w t,
# theta = k_a c0 / k_w (aminolysis vs hydrolysis of the activated monomer).
#   da/dtau = -a - theta a S,  dn1 = a - theta a n1,  dnL = theta a (n_{L-1} - n_L)
def one_shot(theta, Lmax=120):
    def f(t, y):
        a = y[0]; n = y[1:]
        S = n.sum()
        dn = np.empty_like(n)
        dn[0] = a - theta * a * n[0]
        dn[1:] = theta * a * (n[:-1] - n[1:])
        dn[-1] += theta * a * n[-1]
        return np.concatenate([[-a - theta * a * S], dn])
    y0 = np.zeros(Lmax + 1); y0[0] = 1.0
    sol = solve_ivp(f, (0, 60), y0, method="LSODA", rtol=1e-8, atol=1e-14)
    n = sol.y[1:, -1]
    L = np.arange(1, Lmax + 1)
    w = L * n / (L * n).sum()
    return w

def longest(w, thr):
    idx = np.where(w >= thr)[0]
    return int(idx.max()) + 1

thetas = np.logspace(-1, 3.5, 91)
W = {th: one_shot(th) for th in thetas}

def fit_theta(target_len, thr):
    for th in thetas:
        if longest(W[th], thr) >= target_len:
            return th
    return float("nan")

data = {"Glu": ((0.02, 10, 0.50), (0.1, 18, 0.90)),
        "Asp": ((0.02, 8, 0.30), (0.1, 13, 0.75)),
        "pSer": ((0.02, 5, 0.50), (0.1, 9, 0.90))}
print("\n=== D. CDI-activated amino acids in solution, one addition (NTRS 19970022298) ===")
print("If the model is right, the fitted theta at 0.1 M should be 5x the one at 0.02 M (theta = k_a c0/k_w).")
rowsD = []
for thr in (1e-3, 1e-4):   # SET detection limit (mass fraction of one oligomer)
    for aa, pts in data.items():
        th = [fit_theta(L, thr) for (_, L, _) in pts]
        yields = [1 - W[t][0] if not math.isnan(t) else float("nan") for t in th]
        ratio = th[1] / th[0]
        rowsD.append({"aa": aa, "thr": thr, "theta": th, "ratio": ratio,
                      "pred_yield": yields, "obs_yield": [p[2] for p in pts]})
        print(f"thr={thr:.0e} {aa:4s}: theta {th[0]:7.2f} -> {th[1]:7.2f}  ratio {ratio:5.1f} (expect 5) | "
              f"oligomer yield pred {yields[0]*100:3.0f}%/{yields[1]*100:3.0f}%  obs {pts[0][2]*100:.0f}%/{pts[1][2]*100:.0f}%")
out["D_one_shot"] = rowsD

# what length one-shot can reach at all: mean length vs theta
print("\none-shot: number-average length of chains vs theta")
for th in (1, 10, 100, 1000):
    w = one_shot(th); L = np.arange(1, len(w) + 1)
    n = w / L; print(f"  theta={th:5d}: Xn={ (w.sum()/n.sum()):.2f}, longest at 1e-3: {longest(w,1e-3)}")

json.dump(out, open("results/compare_experiments.json", "w"), indent=1, default=float)
