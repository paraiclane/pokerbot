export type Suit = 'hearts' | 'diamonds' | 'clubs' | 'spades';
export type Rank = '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K' | 'A';

export interface Card {
    suit: Suit;
    rank: Rank;
}

export enum HandRank {
    HighCard = 0,
    Pair = 1,
    TwoPair = 2,
    ThreeOfAKind = 3,
    Straight = 4,
    Flush = 5,
    FullHouse = 6,
    FourOfAKind = 7,
    StraightFlush = 8,
    RoyalFlush = 9,
}

export interface HandEvaluation {
    rank: HandRank;
    value: number; // For comparing hands of the same rank
    description: string;
}

export type Action = 'fold' | 'check' | 'call' | 'bet' | 'raise';

export interface GameState {
    pot: number;
    communityCards: Card[];
    players: Player[];
    currentPlayerIndex: number;
    dealerIndex: number;
    smallBlind: number;
    bigBlind: number;
    currentBet: number;
    stage: 'pre-flop' | 'flop' | 'turn' | 'river' | 'showdown';
    winner?: string;
    winAmount?: number;
}

export interface Player {
    id: string;
    name: string;
    cards: Card[];
    chips: number;
    currentBet: number;
    isFolded: boolean;
    isAllIn: boolean;
    isBot: boolean;
    hasActed: boolean;
}
