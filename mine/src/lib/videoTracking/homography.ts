// Direct Linear Transform: solves the 3x3 homography that maps video-pixel
// points to the app's normalized pitch space (0..1 x, 0..1 y), given >=4
// point correspondences the coach clicks during calibration. Pure linear
// algebra, no external dependency.
export interface Point { x: number; y: number }
export interface PointPair { video: Point; pitch: Point }

// Row-major 3x3: [h11,h12,h13, h21,h22,h23, h31,h32,h33]
export type Mat3 = [number, number, number, number, number, number, number, number, number];

function solveLinearSystem(A: number[][], b: number[]): number[] | null {
  const n = A.length;
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[pivotRow][col])) pivotRow = r;
    }
    if (Math.abs(M[pivotRow][col]) < 1e-10) return null;
    [M[col], M[pivotRow]] = [M[pivotRow], M[col]];

    const pivot = M[col][col];
    for (let c = col; c <= n; c++) M[col][c] /= pivot;

    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r][col];
      if (factor === 0) continue;
      for (let c = col; c <= n; c++) M[r][c] -= factor * M[col][c];
    }
  }

  return M.map(row => row[n]);
}

export function computeHomography(pairs: PointPair[]): Mat3 | null {
  if (pairs.length < 4) return null;

  // Each pair contributes two rows to A*h = b, solving for h11..h32 (h33=1).
  const A: number[][] = [];
  const b: number[] = [];
  for (const { video: v, pitch: p } of pairs) {
    A.push([v.x, v.y, 1, 0, 0, 0, -v.x * p.x, -v.y * p.x]);
    b.push(p.x);
    A.push([0, 0, 0, v.x, v.y, 1, -v.x * p.y, -v.y * p.y]);
    b.push(p.y);
  }

  // Normal equations (A^T A) h = A^T b — least-squares fit for >4 points,
  // exact solve for exactly 4.
  const AtA: number[][] = Array.from({ length: 8 }, () => Array(8).fill(0));
  const Atb: number[] = Array(8).fill(0);
  for (let row = 0; row < A.length; row++) {
    for (let i = 0; i < 8; i++) {
      Atb[i] += A[row][i] * b[row];
      for (let j = 0; j < 8; j++) AtA[i][j] += A[row][i] * A[row][j];
    }
  }

  const h = solveLinearSystem(AtA, Atb);
  if (!h) return null;
  return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
}

export function projectPoint(H: Mat3, x: number, y: number): Point {
  const denom = H[6] * x + H[7] * y + H[8];
  return {
    x: (H[0] * x + H[1] * y + H[2]) / denom,
    y: (H[3] * x + H[4] * y + H[5]) / denom,
  };
}
