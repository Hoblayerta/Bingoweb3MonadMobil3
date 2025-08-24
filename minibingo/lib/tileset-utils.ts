// Helper function to calculate background position for tileset sprites
export function getCardBackgroundPosition(cardValue: number): string {
  // Determine which tileset and position within that tileset
  const isFirstTileset = cardValue <= 12;
  const cardIndex = isFirstTileset ? cardValue - 1 : cardValue - 13;
  
  // Calculate position in 4x3 grid (4 columns, 3 rows)
  const col = cardIndex % 4;
  const row = Math.floor(cardIndex / 4);
  
  // Convert to percentage position
  const xPercent = (col / 3) * 100; // 3 = columns - 1
  const yPercent = (row / 2) * 100; // 2 = rows - 1
  
  return `${xPercent}% ${yPercent}%`;
}