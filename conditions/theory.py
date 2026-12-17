"""Peptide chain growth conditions: literature values and closed-form results.

Every number is tagged:
  MEAS  = measured value taken from a source (see SOURCES.md)
  DERIV = derived here from measured values
  SET   = assumed (set by us); the result's dependence on it is shown in sensitivity.py
"""
import math

R = 8.314  # J/mol/K

# --- peptide bond hydrolysis (uncatalysed, neutral water) ---
KH_25 = math.log(2) / (400 * 365.25 * 86400)   # MEAS t1/2 ~400 y at 25 C (Radzicka & Wolfenden 1996)
KH_100 = math.log(2) / (5.5 * 7 * 86400)       # MEAS t1/2 ~5.5 weeks at 100 C (same source)
EA_H = R * math.log(KH_100 / KH_25) / (1 / 298.15 - 1 / 373.15)  # DERIV ~102 kJ/mol
PH10_FACTOR = 8.4e-7 / 1.4e-7                  # MEAS k_scission pH10 / pH7 at 95 C (Sun et al. 2020) = 6


def k_h(T_C, ph_factor=1.0):
    """bond hydrolysis rate constant per bond, s^-1, at water activity 1."""
    T = T_C + 273.15
    return KH_25 * math.exp(-EA_H / R * (1 / T - 1 / 298.15)) * ph_factor


# --- condensation equilibrium, per bond, K = [bond] a_w / ([NH2 end][COOH end]), M^-1 ---
K_25_GLYGLY = 2.51e-3   # MEAS 2Gly -> GlyGly + H2O, 25 C neutral (Kitadai 2014)
K_25_ELONG = 8.5e-4     # DERIV Gly + GlyGly -> Gly3 from Kitadai's tabulated dGf (water dGf added by us)
DH_LOW, DH_HIGH = 6.9e3, 13.5e3  # DERIV J/mol, from the same table (dimer / trimer step); constant-dH assumed


def K_eq(T_C, K25=K_25_GLYGLY, dH=DH_HIGH):
    T = T_C + 273.15
    return K25 * math.exp(-dH / R * (1 / T - 1 / 298.15))


# --- closed-form results ---
def Xn_from_lambda(lam):
    """Number-average chain length at equilibrium (Flory, equal reactivity).
    p/(1-p)^2 = lam  ->  Xn = 1/(1-p) = (1 + sqrt(1 + 4 lam)) / 2   (exact)"""
    return (1 + math.sqrt(1 + 4 * lam)) / 2


def lambda_needed(N):
    """Drive needed for mean length N: lam = N (N - 1). Same for equilibrium (lam = K c / a_w)
    and for driven growth against random scission (lam = g / k_h)."""
    return N * (N - 1)


def p_from_lambda(lam):
    return 1 - 1 / Xn_from_lambda(lam)


if __name__ == "__main__":
    print(f"k_h(25C) = {k_h(25):.2e} /s, k_h(100C) = {k_h(100):.2e} /s, Ea = {EA_H/1e3:.0f} kJ/mol")
    for T in (25, 65, 85, 90, 130, 225):
        print(f"T={T:4d}C  k_h={k_h(T):.2e}/s (t1/2 {math.log(2)/k_h(T)/86400:.3g} d)  "
              f"K={K_eq(T, dH=DH_LOW):.2e}..{K_eq(T, dH=DH_HIGH):.2e} /M")
    for N in (2, 5, 10, 20, 50, 100):
        print(f"N={N:3d}: lambda needed = {lambda_needed(N)}")
