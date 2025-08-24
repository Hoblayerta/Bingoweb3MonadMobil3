// Tileset configuration for Bingo cards
export interface TilePosition {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TilesetConfig {
  imagePath: string;
  tileSize: { width: number; height: number };
  columns: number;
  rows: number;
  cardMappings: number[];
}

// Card dimensions from Godot: Vector2(500, 666)
export const CARD_SIZE = { width: 500, height: 666 };

// Tileset configurations
export const TILESET_CONFIGS: Record<string, TilesetConfig> = {
  tileset_1: {
    imagePath: '/tilesets/cards_tileset_1.png',
    tileSize: CARD_SIZE,
    columns: 4,
    rows: 3,
    cardMappings: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
  },
  tileset_2: {
    imagePath: '/tilesets/cards_tileset_2.png',
    tileSize: CARD_SIZE,
    columns: 4,
    rows: 3,
    cardMappings: [13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24]
  }
};

export class TilesetManager {
  // Get tileset and position for a specific card number
  static getCardInfo(cardNumber: number): {
    tilesetKey: string;
    position: TilePosition;
    imagePath: string;
  } | null {
    // Find which tileset contains this card
    for (const [tilesetKey, config] of Object.entries(TILESET_CONFIGS)) {
      const cardIndex = config.cardMappings.indexOf(cardNumber);
      
      if (cardIndex !== -1) {
        // Calculate position in tileset (4 columns x 3 rows)
        const col = cardIndex % config.columns;
        const row = Math.floor(cardIndex / config.columns);
        
        const position: TilePosition = {
          x: col * config.tileSize.width,
          y: row * config.tileSize.height,
          width: config.tileSize.width,
          height: config.tileSize.height
        };

        return {
          tilesetKey,
          position,
          imagePath: config.imagePath
        };
      }
    }
    
    return null;
  }

  // Get CSS background-position for a card
  static getBackgroundPosition(cardNumber: number): string {
    const cardInfo = this.getCardInfo(cardNumber);
    if (!cardInfo) return '0 0';

    const { position } = cardInfo;
    return `-${position.x}px -${position.y}px`;
  }

  // Get CSS styles for displaying a card from tileset
  static getCardStyles(cardNumber: number, displaySize?: { width: number; height: number }): React.CSSProperties {
    const cardInfo = this.getCardInfo(cardNumber);
    if (!cardInfo) {
      return {};
    }

    const { position, imagePath } = cardInfo;
    const config = TILESET_CONFIGS[cardInfo.tilesetKey];
    
    // Calculate scale if displaySize is provided
    const scale = displaySize ? {
      scaleX: displaySize.width / config.tileSize.width,
      scaleY: displaySize.height / config.tileSize.height
    } : { scaleX: 1, scaleY: 1 };

    // Calculate background size (tileset dimensions scaled)
    const backgroundWidth = config.columns * config.tileSize.width * scale.scaleX;
    const backgroundHeight = config.rows * config.tileSize.height * scale.scaleY;

    return {
      backgroundImage: `url(${imagePath})`,
      backgroundPosition: `-${position.x * scale.scaleX}px -${position.y * scale.scaleY}px`,
      backgroundSize: `${backgroundWidth}px ${backgroundHeight}px`,
      backgroundRepeat: 'no-repeat',
      width: displaySize?.width || config.tileSize.width,
      height: displaySize?.height || config.tileSize.height,
      imageRendering: 'pixelated' as const, // For crisp pixel art scaling
    };
  }

  // Generate CSS sprite classes for all cards
  static generateSpriteCSS(baseClassName: string = 'bingo-card'): string {
    let css = '';
    
    for (let cardNumber = 1; cardNumber <= 24; cardNumber++) {
      const cardInfo = this.getCardInfo(cardNumber);
      if (!cardInfo) continue;

      const { position, imagePath } = cardInfo;
      const config = TILESET_CONFIGS[cardInfo.tilesetKey];

      css += `
.${baseClassName}-${cardNumber} {
  background-image: url(${imagePath});
  background-position: -${position.x}px -${position.y}px;
  background-size: ${config.columns * config.tileSize.width}px ${config.rows * config.tileSize.height}px;
  background-repeat: no-repeat;
  width: ${config.tileSize.width}px;
  height: ${config.tileSize.height}px;
  image-rendering: pixelated;
}
`;
    }
    
    return css;
  }

  // Preload all tileset images
  static preloadTilesets(): Promise<void[]> {
    const promises = Object.values(TILESET_CONFIGS).map(config => {
      return new Promise<void>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve();
        img.onerror = reject;
        img.src = config.imagePath;
      });
    });

    return Promise.all(promises);
  }

  // Get all card numbers from a specific tileset
  static getCardsByTileset(tilesetKey: string): number[] {
    const config = TILESET_CONFIGS[tilesetKey];
    return config ? [...config.cardMappings] : [];
  }

  // Validate that all cards 1-24 are mapped
  static validateTilesetMappings(): boolean {
    const allMappedCards = Object.values(TILESET_CONFIGS)
      .flatMap(config => config.cardMappings)
      .sort((a, b) => a - b);
    
    const expectedCards = Array.from({ length: 24 }, (_, i) => i + 1);
    
    return JSON.stringify(allMappedCards) === JSON.stringify(expectedCards);
  }
}