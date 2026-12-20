export interface GridLayout {
  readonly columns: number;
  readonly rows: number;
  /** Card width in CSS pixels; height is width / aspect. */
  readonly cardWidth: number;
  readonly cardHeight: number;
}

/**
 * Chooses the column count that gives the biggest cards while the whole board
 * fits inside `width` x `height`. Cards keep a fixed aspect ratio (width/height).
 * Ties (e.g. when cards hit `maxCardWidth`) go to the layout with fewer empty
 * slots, then to the one whose shape best matches the available space.
 */
export function bestGrid(
  cardCount: number,
  width: number,
  height: number,
  options: { gap: number; aspect: number; maxCardWidth: number },
): GridLayout {
  const { gap, aspect, maxCardWidth } = options;
  const spaceAspect = width > 0 && height > 0 ? width / height : 1;

  const candidates = [];
  for (let columns = 1; columns <= cardCount; columns++) {
    const rows = Math.ceil(cardCount / columns);
    const empty = columns * rows - cardCount;
    if (empty >= columns) continue; // a whole empty row is never useful
    const widthLimit = (width - gap * (columns - 1)) / columns;
    const heightLimit = ((height - gap * (rows - 1)) / rows) * aspect;
    const cardWidth = Math.max(0, Math.floor(Math.min(widthLimit, heightLimit, maxCardWidth)));
    const boardAspect = (columns * cardWidth) / Math.max(1, (rows * cardWidth) / aspect);
    const shapeMismatch = Math.abs(Math.log(Math.max(boardAspect, 1e-6) / spaceAspect));
    candidates.push({ columns, rows, cardWidth, empty, shapeMismatch });
  }
  candidates.sort(
    (a, b) => b.cardWidth - a.cardWidth || a.empty - b.empty || a.shapeMismatch - b.shapeMismatch,
  );
  const best = candidates[0];
  if (!best) throw new Error(`No layout for ${cardCount} cards`);
  return {
    columns: best.columns,
    rows: best.rows,
    cardWidth: best.cardWidth,
    cardHeight: Math.floor(best.cardWidth / aspect),
  };
}
