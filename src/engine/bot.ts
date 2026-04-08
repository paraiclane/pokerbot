import { Action, Card, GameState, Player } from './types';
import { evaluateHand } from './handEvaluator';

export interface BotDecision {
    action: Action;
    amount: number;
    reason: string;
}

export type BotPersonality = 'tight' | 'aggressive' | 'balanced';

export class PokerBot {
    static getDecision(gameState: GameState, botPlayer: Player): BotDecision {
        const personality = this.getPersonality(botPlayer.id);
        const handStrength = this.calculateHandStrength(botPlayer.cards, gameState.communityCards);
        const potOdds = (gameState.currentBet - botPlayer.currentBet) / (gameState.pot + (gameState.currentBet - botPlayer.currentBet));
        const position = this.getPosition(gameState, botPlayer);

        // Adjust strength based on potential (draws)
        const potential = this.calculatePotential(botPlayer.cards, gameState.communityCards);
        const totalStrength = handStrength + potential;

        if (personality === 'tight') {
            if (totalStrength < 0.4 && potOdds > 0.2) return { action: 'fold', amount: 0, reason: 'I only play strong hands.' };
            if (totalStrength > 0.8) return { action: 'raise', amount: gameState.currentBet + gameState.bigBlind * 3, reason: 'Monster hand!' };
        }

        if (personality === 'aggressive') {
            if (totalStrength > 0.5) return { action: 'raise', amount: gameState.currentBet + gameState.bigBlind * 2, reason: 'Applying pressure.' };
            if (totalStrength < 0.2 && Math.random() < 0.1) return { action: 'raise', amount: gameState.currentBet + gameState.bigBlind * 2, reason: 'Time for a bluff.' };
        }

        // Balanced / Default
        if (totalStrength < 0.25 && potOdds > 0.3) return { action: 'fold', amount: 0, reason: 'The price is too high for this hand.' };
        if (totalStrength > 0.75) return { action: 'raise', amount: gameState.currentBet + gameState.bigBlind * 2, reason: 'Value betting.' };
        if (totalStrength > 0.4 || potOdds < 0.25) return { action: 'call', amount: 0, reason: 'Let\'s see the next card.' };

        return { action: 'fold', amount: 0, reason: 'Folding is often the right play.' };
    }

    static getFeedback(gameState: GameState, player: Player, action: Action, amount: number): string {
        const handStrength = this.calculateHandStrength(player.cards, gameState.communityCards);
        const potential = this.calculatePotential(player.cards, gameState.communityCards);
        const totalStrength = handStrength + potential;
        const potOdds = (gameState.currentBet - player.currentBet) / (gameState.pot + (gameState.currentBet - player.currentBet));

        if (action === 'fold' && totalStrength > 0.7) return "You folded a very strong hand! You likely had the best of it.";
        if (action === 'call' && totalStrength < 0.2 && potOdds > 0.4) return "Calling here is risky. You're paying too much for a weak hand.";
        if ((action === 'raise' || action === 'bet') && totalStrength < 0.3) return "Nice bluff! Just make sure you pick your spots carefully.";
        if (action === 'check' && totalStrength > 0.8) return "You're trapping! A check here can be good, but don't miss out on value.";
        if (action === 'call' && potential > 0.3 && potOdds < 0.3) return "Good call. You have a strong draw and the price is right.";

        return "Solid play. You're reading the situation well.";
    }

    private static getPersonality(id: string): BotPersonality {
        const hash = id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
        const types: BotPersonality[] = ['tight', 'aggressive', 'balanced'];
        return types[hash % types.length];
    }

    private static getPosition(gameState: GameState, player: Player): 'early' | 'late' {
        const index = gameState.players.findIndex(p => p.id === player.id);
        const relativeIndex = (index - gameState.dealerIndex + gameState.players.length) % gameState.players.length;
        return relativeIndex > gameState.players.length / 2 ? 'late' : 'early';
    }

    private static calculateHandStrength(holeCards: Card[], communityCards: Card[]): number {
        const allCards = [...holeCards, ...communityCards];
        if (allCards.length < 2) return 0;
        const evaluation = evaluateHand(allCards);
        return evaluation.rank / 9;
    }

    private static calculatePotential(holeCards: Card[], communityCards: Card[]): number {
        if (communityCards.length === 0) {
            // Pre-flop potential based on high cards and pairs
            const r1 = holeCards[0].rank;
            const r2 = holeCards[1].rank;
            if (r1 === r2) return 0.4; // Pair
            if (holeCards[0].suit === holeCards[1].suit) return 0.2; // Suited
            return 0.1;
        }
        if (communityCards.length >= 5) return 0;

        // Simplified draw calculation
        const allCards = [...holeCards, ...communityCards];
        const suits = allCards.map(c => c.suit);
        const suitCounts = suits.reduce((acc, s) => ({ ...acc, [s]: (acc[s] || 0) + 1 }), {} as any);
        if (Object.values(suitCounts).some(v => v === 4)) return 0.3; // Flush draw

        // Straight draw (very simplified)
        const ranks = allCards.map(c => this.getRankValue(c.rank)).sort((a, b) => a - b);
        const uniqueRanks = Array.from(new Set(ranks));
        for (let i = 0; i <= uniqueRanks.length - 4; i++) {
            if (uniqueRanks[i + 3] - uniqueRanks[i] <= 4) return 0.2; // Straight draw
        }

        return 0;
    }

    private static getRankValue(rank: string): number {
        const values: Record<string, number> = {
            '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10,
            'J': 11, 'Q': 12, 'K': 13, 'A': 14
        };
        return values[rank] || 0;
    }
}
