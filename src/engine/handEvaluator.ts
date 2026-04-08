import { Card, HandEvaluation, HandRank, Rank } from './types';

const RANK_VALUE: Record<Rank, number> = {
    '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10,
    'J': 11, 'Q': 12, 'K': 13, 'A': 14
};

export function evaluateHand(cards: Card[]): HandEvaluation {
    if (cards.length < 5) {
        return { rank: HandRank.HighCard, value: 0, description: 'Incomplete Hand' };
    }

    // Get all combinations of 5 cards from the available cards (usually 7)
    const combinations = getCombinations(cards, 5);
    let bestEval: HandEvaluation = { rank: HandRank.HighCard, value: 0, description: '' };

    for (const combo of combinations) {
        const currentEval = evaluateFiveCards(combo);
        if (compareEvaluations(currentEval, bestEval) > 0) {
            bestEval = currentEval;
        }
    }

    return bestEval;
}

function evaluateFiveCards(cards: Card[]): HandEvaluation {
    const sorted = [...cards].sort((a, b) => RANK_VALUE[b.rank] - RANK_VALUE[a.rank]);
    const ranks = sorted.map(c => c.rank);
    const suits = sorted.map(c => c.suit);

    const isFlush = suits.every(s => s === suits[0]);
    const isStraight = checkStraight(ranks);

    const counts = getRankCounts(ranks);
    const countValues = Object.values(counts).sort((a, b) => b - a);

    // Royal Flush & Straight Flush
    if (isFlush && isStraight) {
        if (ranks[0] === 'A' && ranks[4] === '10') {
            return { rank: HandRank.RoyalFlush, value: calculateValue(HandRank.RoyalFlush, ranks), description: 'Royal Flush' };
        }
        return { rank: HandRank.StraightFlush, value: calculateValue(HandRank.StraightFlush, ranks), description: 'Straight Flush' };
    }

    // Four of a Kind
    if (countValues[0] === 4) {
        const quadRank = Object.keys(counts).find(r => counts[r as Rank] === 4) as Rank;
        const kicker = ranks.find(r => r !== quadRank) as Rank;
        return { rank: HandRank.FourOfAKind, value: calculateValue(HandRank.FourOfAKind, [quadRank, kicker]), description: `Four of a Kind, ${quadRank}s` };
    }

    // Full House
    if (countValues[0] === 3 && countValues[1] === 2) {
        const tripsRank = Object.keys(counts).find(r => counts[r as Rank] === 3) as Rank;
        const pairRank = Object.keys(counts).find(r => counts[r as Rank] === 2) as Rank;
        return { rank: HandRank.FullHouse, value: calculateValue(HandRank.FullHouse, [tripsRank, pairRank]), description: `Full House, ${tripsRank}s over ${pairRank}s` };
    }

    // Flush
    if (isFlush) {
        return { rank: HandRank.Flush, value: calculateValue(HandRank.Flush, ranks), description: `Flush, ${ranks[0]} high` };
    }

    // Straight
    if (isStraight) {
        return { rank: HandRank.Straight, value: calculateValue(HandRank.Straight, ranks), description: `Straight, ${ranks[0]} high` };
    }

    // Three of a Kind
    if (countValues[0] === 3) {
        const tripsRank = Object.keys(counts).find(r => counts[r as Rank] === 3) as Rank;
        const kickers = ranks.filter(r => r !== tripsRank);
        return { rank: HandRank.ThreeOfAKind, value: calculateValue(HandRank.ThreeOfAKind, [tripsRank, ...kickers]), description: `Three of a Kind, ${tripsRank}s` };
    }

    // Two Pair
    if (countValues[0] === 2 && countValues[1] === 2) {
        const pairs = Object.keys(counts).filter(r => counts[r as Rank] === 2).sort((a, b) => RANK_VALUE[b as Rank] - RANK_VALUE[a as Rank]) as Rank[];
        const kicker = ranks.find(r => !pairs.includes(r)) as Rank;
        return { rank: HandRank.TwoPair, value: calculateValue(HandRank.TwoPair, [...pairs, kicker]), description: `Two Pair, ${pairs[0]}s and ${pairs[1]}s` };
    }

    // Pair
    if (countValues[0] === 2) {
        const pairRank = Object.keys(counts).find(r => counts[r as Rank] === 2) as Rank;
        const kickers = ranks.filter(r => r !== pairRank);
        return { rank: HandRank.Pair, value: calculateValue(HandRank.Pair, [pairRank, ...kickers]), description: `Pair of ${pairRank}s` };
    }

    // High Card
    return { rank: HandRank.HighCard, value: calculateValue(HandRank.HighCard, ranks), description: `High Card, ${ranks[0]}` };
}

function checkStraight(ranks: Rank[]): boolean {
    const values = ranks.map(r => RANK_VALUE[r]);
    // Handle Ace-low straight (A, 2, 3, 4, 5)
    if (ranks.includes('A') && ranks.includes('2') && ranks.includes('3') && ranks.includes('4') && ranks.includes('5')) {
        return true;
    }
    for (let i = 0; i < values.length - 1; i++) {
        if (values[i] - values[i + 1] !== 1) return false;
    }
    return true;
}

function getRankCounts(ranks: Rank[]): Record<Rank, number> {
    const counts: Record<string, number> = {};
    for (const r of ranks) {
        counts[r] = (counts[r] || 0) + 1;
    }
    return counts as Record<Rank, number>;
}

function calculateValue(rank: HandRank, sortedRanks: Rank[]): number {
    // Use a base-15 system to ensure unique values for comparison
    // rank * 15^5 + r1 * 15^4 + r2 * 15^3 + ...
    let value = rank * Math.pow(15, 5);
    for (let i = 0; i < sortedRanks.length; i++) {
        // Special case for Ace-low straight
        let rVal = RANK_VALUE[sortedRanks[i]];
        if (rank === HandRank.Straight && sortedRanks[0] === 'A' && sortedRanks[1] === '5') {
            // If it's an Ace-low straight, the 'A' should be treated as value 1 for ranking purposes
            // but the sortedRanks will have A at index 0. This is a bit tricky.
            // Actually, for Ace-low straight, the high card is 5.
            // Let's just adjust the values for that specific case.
            rVal = i === 0 ? 1 : rVal;
        }
        value += rVal * Math.pow(15, 4 - i);
    }
    return value;
}

function compareEvaluations(a: HandEvaluation, b: HandEvaluation): number {
    return a.value - b.value;
}

function getCombinations<T>(array: T[], size: number): T[][] {
    const result: T[][] = [];
    function helper(start: number, combo: T[]) {
        if (combo.length === size) {
            result.push([...combo]);
            return;
        }
        for (let i = start; i < array.length; i++) {
            combo.push(array[i]);
            helper(i + 1, combo);
            combo.pop();
        }
    }
    helper(0, []);
    return result;
}
