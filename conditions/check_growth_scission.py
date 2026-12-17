"""Check the mean-length law L(L-1) = g/h against a full population-balance simulation.

Chains grow at their amine end at rate g (one residue per 1/g), every bond breaks at rate h,
both fragments keep an amine end and keep growing. Optional seeding s (new length-1 chains).
Moment equations (exact for this model):
    dM/dt = g N + s,   dN/dt = h (M - N) + s,   so  dL/dt = g - h L (L - 1) - (s/N)(L - 1)
Without seeding the mean goes to L* with L*(L*-1) = g/h regardless of the starting distribution.
"""
import json, math
import numpy as np

def simulate(g, h, s=0.0, Lmax=400, t_end=None, n0=None):
    n = np.zeros(Lmax + 1)
    if n0 is None:
        n[1] = 1.0
    else:
        n[: len(n0)] = n0
    L = np.arange(Lmax + 1)
    t_end = t_end or 40.0 / math.sqrt(g * h)
    dt = 0.05 / (g + h * Lmax)
    t = 0.0
    while t < t_end:
        tail = np.cumsum(n[::-1])[::-1]           # sum_{M>=L} n_M
        above = np.append(tail[1:], 0.0)          # sum_{M>L} n_M
        grow_in = np.zeros_like(n); grow_in[2:] = g * n[1:-1]
        dn = grow_in - g * n
        dn[-1] += g * n[-1]                       # top bin does not grow out (kept small by Lmax)
        dn += -h * np.maximum(L - 1, 0) * n + 2 * h * above
        dn[1] += s
        dn[0] = 0
        n = n + dt * dn
        t += dt
    N = n[1:].sum(); M = (L * n).sum()
    return M / N, n

if __name__ == "__main__":
    out = []
    for g_over_h in (2, 20, 90, 380, 2450):
        h = 1.0; g = g_over_h * h
        Lsim, n = simulate(g, h, Lmax=max(200, int(8 * math.sqrt(g_over_h)) + 50))
        Lth = (1 + math.sqrt(1 + 4 * g_over_h)) / 2
        out.append({"g_over_h": g_over_h, "L_sim": Lsim, "L_theory": Lth})
        print(f"g/h={g_over_h:5d}  simulated mean {Lsim:7.2f}  theory {Lth:7.2f}")
    # start from long chains instead of monomers: same end point
    n0 = np.zeros(301); n0[300] = 1.0
    Lsim, _ = simulate(90.0, 1.0, Lmax=400, n0=n0)
    print(f"start at 300-mers, g/h=90: simulated mean {Lsim:.2f} (theory 10.0)")
    out.append({"g_over_h": 90, "start": "300-mers", "L_sim": Lsim, "L_theory": 10.0})
    json.dump(out, open("results/check_growth_scission.json", "w"), indent=1)
