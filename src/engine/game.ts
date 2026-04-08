import { Card, GameState, Player, Action, HandRank } from './types';
import { Deck } from './deck';
import { evaluateHand } from './handEvaluator';

export class PokerGame {
    private state: GameState;
    private deck: Deck;

    constructor(playerNames: string[], initialChips: number = 1000, smallBlind: number = 10, bigBlind: number = 20) {
        this.deck = new Deck();
        const players: Player[] = playerNames.map((name, index) => ({
            id: `p${index}`,
            name,
            cards: [],
            chips: initialChips,
            currentBet: 0,
            isFolded: false,
            isAllIn: false,
            isBot: index > 0,
            hasActed: false,
        }));

        this.state = {
            pot: 0,
            communityCards: [],
            players,
            currentPlayerIndex: 0,
            dealerIndex: 0,
            smallBlind,
            bigBlind,
            currentBet: 0,
            stage: 'pre-flop',
        };
    }

    getState(): GameState {
        return { ...this.state };
    }

    startHand() {
        this.deck.reset();
        this.state.communityCards = [];
        this.state.stage = 'pre-flop';
        this.state.pot = 0;
        this.state.currentBet = this.state.bigBlind;

        // Reset players
        this.state.players.forEach(p => {
            p.cards = this.deck.drawMultiple(2);
            p.currentBet = 0;
            p.isFolded = false;
            p.isAllIn = false;
            p.hasActed = false;
        });

        // Blinds
        const sbIndex = (this.state.dealerIndex + 1) % this.state.players.length;
        const bbIndex = (this.state.dealerIndex + 2) % this.state.players.length;

        this.postBlind(sbIndex, this.state.smallBlind);
        this.postBlind(bbIndex, this.state.bigBlind);

        this.state.currentPlayerIndex = (bbIndex + 1) % this.state.players.length;
    }

    private postBlind(playerIndex: number, amount: number) {
        const player = this.state.players[playerIndex];
        const actualAmount = Math.min(player.chips, amount);
        player.chips -= actualAmount;
        player.currentBet = actualAmount;
        this.state.pot += actualAmount;
        if (player.chips === 0) player.isAllIn = true;
    }

    handleAction(action: Action, amount: number = 0) {
        const player = this.state.players[this.state.currentPlayerIndex];

        switch (action) {
            case 'fold':
                player.isFolded = true;
                break;
            case 'check':
                // No change to bet
                break;
            case 'call':
                const callAmount = this.state.currentBet - player.currentBet;
                this.executeBet(player, callAmount);
                break;
            case 'bet':
            case 'raise':
                const totalBet = amount;
                const raiseAmount = totalBet - player.currentBet;
                this.executeBet(player, raiseAmount);
                this.state.currentBet = totalBet;
                break;
        }

        player.hasActed = true;
        this.nextTurn();
    }

    private executeBet(player: Player, amount: number) {
        const actualAmount = Math.min(player.chips, amount);
        player.chips -= actualAmount;
        player.currentBet += actualAmount;
        this.state.pot += actualAmount;
        if (player.chips === 0) player.isAllIn = true;
    }

    private nextTurn() {
        // Check if only one player remains
        const activePlayers = this.state.players.filter(p => !p.isFolded);
        if (activePlayers.length === 1) {
            this.resolveEarlyWinner(activePlayers[0]);
            return;
        }

        // Check if round is over
        if (this.isRoundOver()) {
            this.nextStage();
        } else {
            this.state.currentPlayerIndex = (this.state.currentPlayerIndex + 1) % this.state.players.length;
            // Skip folded or all-in players
            while (this.state.players[this.state.currentPlayerIndex].isFolded || this.state.players[this.state.currentPlayerIndex].isAllIn) {
                this.state.currentPlayerIndex = (this.state.currentPlayerIndex + 1) % this.state.players.length;
                if (this.isRoundOver()) {
                    this.nextStage();
                    return;
                }
            }
        }
    }

    private resolveEarlyWinner(winner: Player) {
        this.state.winner = winner.name;
        this.state.winAmount = this.state.pot;
        winner.chips += this.state.pot;
        this.state.pot = 0;
        this.state.stage = 'showdown';
        this.state.dealerIndex = (this.state.dealerIndex + 1) % this.state.players.length;
    }

    private isRoundOver(): boolean {
        const activePlayers = this.state.players.filter(p => !p.isFolded && !p.isAllIn);
        if (activePlayers.length <= 1) return true;

        const allMatched = this.state.players.every(p =>
            p.isFolded || p.isAllIn || p.currentBet === this.state.currentBet
        );

        // Ensure everyone has had a chance to act
        // We can check if the current player is the one who made the last aggressive move
        // or if we've gone around the table at least once.
        // For now, let's add a simple 'hasActed' property to players.
        const everyoneActed = this.state.players.every(p =>
            p.isFolded || p.isAllIn || (p as any).hasActed
        );

        return allMatched && everyoneActed;
    }

    private nextStage() {
        // Reset current bets and hasActed for next round
        this.state.players.forEach(p => {
            p.currentBet = 0;
            p.hasActed = false;
        });
        this.state.currentBet = 0;

        switch (this.state.stage) {
            case 'pre-flop':
                this.state.communityCards.push(...this.deck.drawMultiple(3));
                this.state.stage = 'flop';
                break;
            case 'flop':
                this.state.communityCards.push(...this.deck.drawMultiple(1));
                this.state.stage = 'turn';
                break;
            case 'turn':
                this.state.communityCards.push(...this.deck.drawMultiple(1));
                this.state.stage = 'river';
                break;
            case 'river':
                this.state.stage = 'showdown';
                this.resolveHand();
                return;
        }

        this.state.currentPlayerIndex = (this.state.dealerIndex + 1) % this.state.players.length;
        while (this.state.players[this.state.currentPlayerIndex].isFolded || this.state.players[this.state.currentPlayerIndex].isAllIn) {
            this.state.currentPlayerIndex = (this.state.currentPlayerIndex + 1) % this.state.players.length;
        }
    }

    private resolveHand() {
        const activePlayers = this.state.players.filter(p => !p.isFolded);
        const evaluations = activePlayers.map(p => ({
            player: p,
            eval: evaluateHand([...p.cards, ...this.state.communityCards])
        }));

        evaluations.sort((a, b) => b.eval.value - a.eval.value);

        // Simple pot distribution (doesn't handle side pots yet)
        const winner = evaluations[0].player;
        this.state.winner = winner.name;
        this.state.winAmount = this.state.pot;
        winner.chips += this.state.pot;
        this.state.pot = 0;

        this.state.dealerIndex = (this.state.dealerIndex + 1) % this.state.players.length;
    }
}
