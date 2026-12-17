// Group markers by their on-screen distance, so zooming separates nearby vehicles.
export function groupLocations(points, project, radius = 40) {
  const groups = [];
  const cells = new Map();
  for (const point of points) {
    const pixel = project([point.latitude, point.longitude]);
    const x = Math.floor(pixel.x / radius);
    const y = Math.floor(pixel.y / radius);
    let group;
    for (let dx = -1; dx <= 1 && !group; dx++) {
      for (let dy = -1; dy <= 1 && !group; dy++) {
        group = (cells.get(`${x + dx}:${y + dy}`) ?? []).find(
          (candidate) =>
            Math.hypot(
              candidate.pixel.x - pixel.x,
              candidate.pixel.y - pixel.y,
            ) < radius,
        );
      }
    }
    if (group) group.points.push(point);
    else {
      group = { pixel, points: [point] };
      groups.push(group);
      const key = `${x}:${y}`;
      cells.set(key, [...(cells.get(key) ?? []), group]);
    }
  }
  return groups;
}
