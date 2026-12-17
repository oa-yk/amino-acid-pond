"""How much each knob moves the reachable mean length N (elasticities and absolute requirements)."""
import math
from theory import k_h, K_eq, DH_LOW, DH_HIGH, EA_H, R, Xn_from_lambda, lambda_needed

print("Route 1: equilibrium (no energy input).  N ~ sqrt(K c / a_w)")
print("  dlnN/dln c = +1/2,  dlnN/dln a_w = -1/2")
for T in (25, 100):
    for dH in (DH_LOW, DH_HIGH):
        e = dH / (2 * R * (T + 273.15) ** 2) * 10
        print(f"  T={T}C dH={dH/1e3:.1f} kJ: +10 K changes N by x{math.exp(e):.2f}")
print("  water activity needed for N at c = 3 M (dissolved) and 20 M (dry film), 25 C and 130 C:")
for N in (5, 10, 20, 50):
    row = []
    for T in (25, 130):
        for c in (3, 20):
            aw = K_eq(T, dH=DH_HIGH) * c / lambda_needed(N)
            row.append(f"T{T} c{c}: {aw:.0e}")
    print(f"   N={N:3d}: " + ", ".join(row))
print("  in liquid water (a_w=1), c=3 M, 25 C: Xn =", round(Xn_from_lambda(K_eq(25) * 3), 4))

print("\nRoute 2: driven growth (activated monomers).  N ~ sqrt(g / k_h)")
for T in (25, 100):
    e = -EA_H / (2 * R * (T + 273.15) ** 2) * 10
    print(f"  T={T}C, g fixed: +10 K changes N by x{math.exp(e):.2f}")
print("  growth rate g needed (residues per chain per time) so that scission does not cap N:")
for N in (10, 50, 100, 300):
    s = []
    for T in (0, 25, 60, 100):
        g = lambda_needed(N) * k_h(T)
        s.append(f"{T}C: 1 per {1/g/86400:.3g} d" if 1 / g > 86400 else f"{T}C: 1 per {1/g/60:.3g} min")
    print(f"   N={N:3d}: " + ", ".join(s))
print("\nOne-shot activation (all activator added once, no retention): Xn ~ 0.72 sqrt(theta), theta = k_a c0 / k_w")
print("  -> theta needed ~ 1.9 N^2;  with k_a/k_w ~ 200-450 /M (fitted, Glu/CDI, see compare_experiments D) N=10 needs c0 ~ 0.4-1 M")
