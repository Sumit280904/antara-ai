// ================================================================
//  GAME REGISTRY — Curated ad-free games for mental wellness
//  All URLs verified: no X-Frame-Options blocking
//  Sources: Open Source (GitHub Pages) + Playpager
// ================================================================

export interface GameMeta {
  id: string;
  name: string;
  description: string;
  category: "fun" | "peace" | "focus";
  moodTags: string[];
  thumbnail: string;
  color: string;
  embedUrl: string;
  source: string;
}

export const GAME_REGISTRY: GameMeta[] = [
  // ═══════════════════════════════
  //  🎮 FUN — Engaging & entertaining
  // ═══════════════════════════════
  {
    id: "flappy-bird",
    name: "Flappy Bird",
    description: "The iconic one-tap game. Navigate through gaps in pipes — simple controls, addictive gameplay, and the perfect quick distraction.",
    category: "fun",
    moodTags: ["bored", "restless", "neutral"],
    thumbnail: "🐦",
    color: "#FBBF24",
    embedUrl: "https://nebezb.com/floppybird/",
    source: "Open Source",
  },
  {
    id: "2048",
    name: "2048",
    description: "Slide numbered tiles to combine them and reach 2048. A modern classic that exercises your brain with every swipe.",
    category: "fun",
    moodTags: ["bored", "neutral", "focused"],
    thumbnail: "🔢",
    color: "#F97316",
    embedUrl: "https://gabrielecirulli.github.io/2048/",
    source: "Open Source",
  },
  {
    id: "hextris",
    name: "Hextris",
    description: "A beautiful hexagonal twist on Tetris. Rotate the hex and match colors as blocks fall from all directions. Mesmerizing and fast-paced.",
    category: "fun",
    moodTags: ["bored", "restless", "energetic"],
    thumbnail: "⬡",
    color: "#EC4899",
    embedUrl: "https://hextris.io/",
    source: "Open Source",
  },
  {
    id: "falling-blocks",
    name: "Falling Blocks",
    description: "Classic block-stacking puzzle. Rotate and place falling pieces to complete lines — timeless, satisfying, and endlessly replayable.",
    category: "fun",
    moodTags: ["bored", "restless", "frustrated"],
    thumbnail: "🧱",
    color: "#EF4444",
    embedUrl: "https://playpager.com/embed/cubes/",
    source: "Playpager",
  },
  {
    id: "solitaire",
    name: "Solitaire",
    description: "Classic Klondike card game. Sort cards by suit from Ace to King. A timeless way to unwind at your own pace.",
    category: "fun",
    moodTags: ["calm", "bored", "neutral"],
    thumbnail: "🃏",
    color: "#14B8A6",
    embedUrl: "https://playpager.com/embed/solitaire/",
    source: "Playpager",
  },

  // ═══════════════════════════════
  //  🧘 PEACE — Calming & relaxing
  // ═══════════════════════════════
  {
    id: "chess",
    name: "Chess",
    description: "The ultimate strategy game. Play against the computer and find calm through deep, thoughtful moves. No rush, no pressure.",
    category: "peace",
    moodTags: ["anxious", "stressed", "calm"],
    thumbnail: "♟️",
    color: "#A78BFA",
    embedUrl: "https://playpager.com/embed/chess/",
    source: "Playpager",
  },
  {
    id: "checkers",
    name: "Checkers",
    description: "A relaxed classic board game. Capture pieces by jumping over them — simple rules, satisfying strategy, no time pressure.",
    category: "peace",
    moodTags: ["anxious", "sad", "calm"],
    thumbnail: "🔴",
    color: "#DC2626",
    embedUrl: "https://playpager.com/embed/checkers/",
    source: "Playpager",
  },
  {
    id: "reversi",
    name: "Reversi",
    description: "Place discs to flip your opponent's pieces. A meditative strategy game that rewards patience and quiet foresight.",
    category: "peace",
    moodTags: ["anxious", "stressed", "focused"],
    thumbnail: "⚫",
    color: "#6366F1",
    embedUrl: "https://playpager.com/embed/reversi/",
    source: "Playpager",
  },

  // ═══════════════════════════════
  //  🧠 FOCUS — Brain training & cognitive
  // ═══════════════════════════════
  {
    id: "sudoku",
    name: "Sudoku",
    description: "Fill the 9×9 grid so every row, column, and box contains 1–9. A proven brain exercise that builds concentration and calm.",
    category: "focus",
    moodTags: ["focused", "calm", "bored"],
    thumbnail: "🔢",
    color: "#3B82F6",
    embedUrl: "https://playpager.com/embed/sudoku/",
    source: "Playpager",
  },
  {
    id: "word-puzzle",
    name: "Word Puzzle",
    description: "Find hidden words in a letter grid. Sharpens vocabulary, pattern recognition, and attention — a quiet mental workout.",
    category: "focus",
    moodTags: ["focused", "neutral", "bored"],
    thumbnail: "🔤",
    color: "#10B981",
    embedUrl: "https://playpager.com/embed/wordpuzzle/",
    source: "Playpager",
  },
];

// ================================================================
//  MOOD MAPPER — Maps ML analysis to game recommendations
// ================================================================

interface AffectSpectrum {
  emotion: string;
  intensity: number;
}

interface MoodInput {
  affectSpectrum?: AffectSpectrum[];
  wellbeingScore?: number;
  crisisLevel?: string;
}

export function getRecommendedGames(input: MoodInput): GameMeta[] {
  const { affectSpectrum = [], wellbeingScore = 5, crisisLevel = "none" } = input;

  if (crisisLevel === "critical" || crisisLevel === "severe") {
    return GAME_REGISTRY.filter(g => g.category === "peace");
  }

  const moodProfile: Record<string, number> = {};
  for (const axis of affectSpectrum) {
    moodProfile[axis.emotion.toLowerCase()] = axis.intensity;
  }

  const anxiety = moodProfile["anxiety"] || 0;
  const stress = moodProfile["stress"] || 0;
  const joy = moodProfile["joy"] || 0;
  const calm = moodProfile["calm"] || 0;
  const focus = moodProfile["focus"] || 0;

  const scored = GAME_REGISTRY.map(game => {
    let score = 0;
    switch (game.category) {
      case "peace":
        score = (anxiety + stress) * 1.5 - joy * 0.3;
        break;
      case "fun":
        score = (100 - joy) * 0.5 + (10 - wellbeingScore) * 5;
        if (joy > 60) score += 30;
        break;
      case "focus":
        score = focus * 1.0 + calm * 0.8 - anxiety * 0.5;
        break;
    }
    return { game, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.map(s => s.game);
}

export function getMoodLabel(affectSpectrum: AffectSpectrum[]): string {
  if (!affectSpectrum || affectSpectrum.length === 0) return "balanced";
  const sorted = [...affectSpectrum].sort((a, b) => b.intensity - a.intensity);
  const dominant = sorted[0];
  if (!dominant || dominant.intensity < 20) return "balanced";
  const labels: Record<string, string> = {
    joy: "happy", stress: "stressed", focus: "focused", calm: "calm", anxiety: "anxious",
  };
  return labels[dominant.emotion.toLowerCase()] || "balanced";
}

export function getMoodMessage(moodLabel: string): string {
  const messages: Record<string, string> = {
    anxious: "These games were chosen to help quiet your mind and ease tension.",
    stressed: "Take a break — these are designed to melt away stress.",
    sad: "Something gentle to lift your spirits.",
    happy: "Ride the wave! Games to match your good energy.",
    focused: "Channel that focus into something fun and challenging.",
    calm: "You're in a great place. Enjoy the moment.",
    balanced: "We picked a mix of games to match your current state.",
  };
  return messages[moodLabel] || messages.balanced;
}
