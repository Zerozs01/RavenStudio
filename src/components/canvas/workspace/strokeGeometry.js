/**
 * Pure geometry helpers for high-refresh-rate freehand drawing & SVG stroke rendering.
 */

const roundCoord = (n) => Math.round(n * 10) / 10;

export const shouldAcceptStrokePoint = (prevPoint, nextPoint, minDistSq = 4) => {
  if (!prevPoint) return true;
  const dx = nextPoint.x - prevPoint.x;
  const dy = nextPoint.y - prevPoint.y;
  return dx * dx + dy * dy >= minDistSq;
};

const getSqSegDist = (p, p1, p2) => {
  let x = p1.x;
  let y = p1.y;
  let dx = p2.x - x;
  let dy = p2.y - y;

  if (dx !== 0 || dy !== 0) {
    const t = ((p.x - x) * dx + (p.y - y) * dy) / (dx * dx + dy * dy);
    if (t > 1) {
      x = p2.x;
      y = p2.y;
    } else if (t > 0) {
      x += dx * t;
      y += dy * t;
    }
  }

  dx = p.x - x;
  dy = p.y - y;
  return dx * dx + dy * dy;
};

const simplifyDPStep = (points, first, last, sqTolerance, simplified) => {
  let maxSqDist = sqTolerance;
  let index = -1;

  for (let i = first + 1; i < last; i += 1) {
    const sqDist = getSqSegDist(points[i], points[first], points[last]);
    if (sqDist > maxSqDist) {
      index = i;
      maxSqDist = sqDist;
    }
  }

  if (maxSqDist > sqTolerance && index !== -1) {
    if (index - first > 1) {
      simplifyDPStep(points, first, index, sqTolerance, simplified);
    }
    simplified.push(points[index]);
    if (last - index > 1) {
      simplifyDPStep(points, index, last, sqTolerance, simplified);
    }
  }
};

/**
 * Ramer-Douglas-Peucker simplification to collapse redundant 1000Hz pointer samples
 * without visible quality loss, drastically cutting SVG path & JSON size.
 */
export const simplifyStrokePoints = (points = [], tolerance = 1.25) => {
  if (!Array.isArray(points) || points.length <= 2) {
    return (points || []).map((p) => ({ x: roundCoord(p.x), y: roundCoord(p.y) }));
  }

  const sqTolerance = tolerance * tolerance;
  const last = points.length - 1;
  const simplified = [points[0]];
  simplifyDPStep(points, 0, last, sqTolerance, simplified);
  simplified.push(points[last]);

  return simplified.map((p) => ({ x: roundCoord(p.x), y: roundCoord(p.y) }));
};

export const buildSmoothStrokePath = (points = []) => {
  if (!Array.isArray(points) || points.length === 0) return "";
  if (points.length === 1) {
    const x = roundCoord(points[0].x);
    const y = roundCoord(points[0].y);
    return `M ${x} ${y} L ${x} ${y}`;
  }
  if (points.length === 2) {
    return `M ${roundCoord(points[0].x)} ${roundCoord(points[0].y)} L ${roundCoord(points[1].x)} ${roundCoord(points[1].y)}`;
  }

  const parts = [`M ${roundCoord(points[0].x)} ${roundCoord(points[0].y)}`];
  for (let i = 1; i < points.length - 2; i += 1) {
    const xc = roundCoord((points[i].x + points[i + 1].x) / 2);
    const yc = roundCoord((points[i].y + points[i + 1].y) / 2);
    parts.push(`Q ${roundCoord(points[i].x)} ${roundCoord(points[i].y)}, ${xc} ${yc}`);
  }
  const penultimate = points[points.length - 2];
  const last = points[points.length - 1];
  parts.push(
    `Q ${roundCoord(penultimate.x)} ${roundCoord(penultimate.y)}, ${roundCoord(last.x)} ${roundCoord(last.y)}`
  );
  return parts.join(" ");
};
