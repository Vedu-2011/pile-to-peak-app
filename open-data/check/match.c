// Least new wood for one pile and one list of pieces. Own method: walk the boards one by one and keep the
// set of "which pieces are covered so far" that can be reached. Written without reading the engine's matcher.
#include <string.h>
#include <math.h>
#define EPS 1e-9
#define MAXP 16
static unsigned char R[1 << MAXP];

double least_new(const double *board, int nb, const double *piece, int np, int max_pieces, double kerf) {
  // Pieces of the same length are interchangeable, so count them instead of naming them.
  double len[MAXP]; int cnt[MAXP], step[MAXP], g = 0, total = 1; double all = 0;
  for (int i = 0; i < np; i++) {
    int k = 0; all += piece[i];
    while (k < g && fabs(len[k] - piece[i]) > 1e-7) k++;
    if (k == g) { len[g] = piece[i]; cnt[g++] = 1; } else cnt[k]++;
  }
  for (int k = 0; k < g; k++) { step[k] = total; total *= cnt[k] + 1; }
  memset(R, 0, total); R[0] = 1;
  for (int b = 0; b < nb && !R[total - 1]; b++) {
    int oa[MAXP * MAXP], ob[MAXP * MAXP], no = 0;
    for (int i = 0; i < g; i++) if (len[i] <= board[b] + EPS) {
      oa[no] = i; ob[no++] = -1;
      if (max_pieces >= 2) for (int j = i; j < g; j++)
        if (len[i] + len[j] + kerf <= board[b] + EPS) { oa[no] = i; ob[no++] = j; }
    }
    // Going down: every option adds to the state number, so this board is never used twice.
    for (int s = total - 1; s >= 0; s--) if (R[s]) for (int o = 0; o < no; o++) {
      int i = oa[o], j = ob[o], ci = s / step[i] % (cnt[i] + 1);
      if (j < 0) { if (ci < cnt[i]) R[s + step[i]] = 1; }
      else if (i == j) { if (ci + 2 <= cnt[i]) R[s + 2 * step[i]] = 1; }
      else if (ci < cnt[i] && s / step[j] % (cnt[j] + 1) < cnt[j]) R[s + step[i] + step[j]] = 1;
    }
  }
  double best = 0;
  for (int s = 0; s < total; s++) if (R[s]) {
    double c = 0; for (int k = 0; k < g; k++) c += len[k] * (s / step[k] % (cnt[k] + 1));
    if (c > best) best = c;
  }
  return all - best < 1e-7 ? 0 : all - best;
}

// Pieces longest first; each takes the first board in pile order that still fits.
double first_fit(const double *board, int nb, const double *piece, int np, int max_pieces, double kerf) {
  double p[MAXP], left[64], neu = 0; int used[64] = {0};
  memcpy(p, piece, np * sizeof(double)); memcpy(left, board, nb * sizeof(double));
  for (int i = 1; i < np; i++) for (int j = i; j > 0 && p[j] > p[j - 1]; j--) { double t = p[j]; p[j] = p[j - 1]; p[j - 1] = t; }
  for (int i = 0; i < np; i++) {
    int b = 0;
    while (b < nb && (used[b] >= max_pieces || p[i] + (used[b] ? kerf : 0) > left[b] + EPS)) b++;
    if (b == nb) neu += p[i]; else { left[b] -= p[i] + (used[b] ? kerf : 0); used[b]++; }
  }
  return neu;
}

// piles: nb boards each. pieces: ns shapes, MAXP slots each, np[] says how many are filled.
void matrix(const double *piles, int n, int nb, const double *pieces, const int *np, int ns, int maxp, double kerf, double *out) {
  for (int i = 0; i < n; i++) for (int s = 0; s < ns; s++)
    out[(long)i * ns + s] = least_new(piles + (long)i * nb, nb, pieces + s * MAXP, np[s], maxp, kerf);
}
