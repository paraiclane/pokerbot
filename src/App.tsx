import React, { useState, useEffect, useCallback } from 'react';
import { PokerGame } from './engine/game';
import { PokerBot } from './engine/bot';
import { Action, GameState } from './engine/types';
import Player from './components/Player';
import Card from './components/Card';
import Chip from './components/Chip';
import SetupScreen from './components/SetupScreen';

interface ChipAnim {
    id: number;
    from: { x: number, y: number };
    to: { x: number, y: number };
}

function App() {
    const [isSetup, setIsSetup] = useState(true);
    const [game, setGame] = useState<PokerGame | null>(null);
    const [gameState, setGameState] = useState<GameState | null>(null);
    const [feedback, setFeedback] = useState<string>("Welcome! Start the hand to play.");
    const [lastAction, setLastAction] = useState<string>("");
    const [isPotBumping, setIsPotBumping] = useState(false);
    const [chipAnims, setChipAnims] = useState<ChipAnim[]>([]);
    const [moveHistory, setMoveHistory] = useState<string[]>([]);
    const [raiseAmount, setRaiseAmount] = useState<number>(0);
    const [error, setError] = useState<string | null>(null);

    const triggerChipAnim = useCallback((playerIndex: number) => {
        try {
            const positions = [
                { x: 400, y: 360 }, // Bottom (You)
                { x: 100, y: 220 }, // Left
                { x: 400, y: 80 },  // Top
                { x: 700, y: 220 }, // Right
            ];
            const from = positions[playerIndex];
            const to = { x: 400, y: 160 }; // Pot center
            const id = Date.now() + Math.random();
            setChipAnims((prev: ChipAnim[]) => [...prev, { id, from, to }]);
        } catch (err) {
            console.error("Error triggering chip animation:", err);
        }
    }, []);

    useEffect(() => {
        if (gameState && gameState.pot > 0) {
            setIsPotBumping(true);
            const timer = setTimeout(() => setIsPotBumping(false), 300);
            return () => clearTimeout(timer);
        }
    }, [gameState?.pot]);

    const processBotTurns = useCallback((currentGame: PokerGame) => {
        try {
            let currentState = currentGame.getState();
            console.log("Processing bot turn. Stage:", currentState.stage, "Current Player:", currentState.currentPlayerIndex);

            if (currentState.stage === 'showdown') {
                setGameState(currentState);
                if (currentState.winner) {
                    const winText = `--- ${currentState.winner} wins $${currentState.winAmount} ---`;
                    setMoveHistory((prev: string[]) => [...prev, winText]);
                }
                return;
            }

            const currentPlayer = currentState.players[currentState.currentPlayerIndex];
            if (currentPlayer && currentPlayer.isBot && !currentPlayer.isFolded && !currentPlayer.isAllIn) {
                const decision = PokerBot.getDecision(currentState, currentPlayer);
                const actionText = `${currentPlayer.name} ${decision.action}${decision.amount > 0 ? ' $' + decision.amount : ''}`;
                setLastAction(actionText);
                setMoveHistory((prev: string[]) => [...prev, actionText]);

                if (decision.action === 'bet' || decision.action === 'raise' || decision.action === 'call') {
                    triggerChipAnim(currentState.currentPlayerIndex);
                }

                currentGame.handleAction(decision.action, decision.amount);
                const newState = currentGame.getState();
                setGameState(newState);

                if (newState.stage !== 'showdown' && newState.players[newState.currentPlayerIndex].isBot) {
                    setTimeout(() => processBotTurns(currentGame), 1000);
                }
            }
        } catch (err) {
            console.error("Error in processBotTurns:", err);
            setError("Bot logic error. Please refresh.");
        }
    }, [triggerChipAnim]);

    const startNewHand = useCallback(() => {
        try {
            if (!game) return;
            console.log("Starting new hand...");
            game.startHand();
            const newState = game.getState();
            setGameState(newState);
            setFeedback("New hand started. Good luck!");
            setLastAction("");
            setMoveHistory((prev) => [...prev, "--- New Hand ---"]);

            if (newState.players[newState.currentPlayerIndex].isBot) {
                setTimeout(() => processBotTurns(game), 1000);
            }
        } catch (err) {
            console.error("Error starting new hand:", err);
            setError("Error starting hand. Please refresh.");
        }
    }, [game, processBotTurns]);

    const handleStartGame = (settings: {
        numPlayers: number;
        startingChips: number;
        smallBlind: number;
        bigBlind: number;
    }) => {
        try {
            console.log("Initializing game with settings:", settings);
            const playerNames = ['You'];
            for (let i = 1; i < settings.numPlayers; i++) {
                playerNames.push(`Bot ${i}`);
            }

            const newGame = new PokerGame(playerNames, settings.startingChips, settings.smallBlind, settings.bigBlind);
            newGame.startHand();

            setGame(newGame);
            setGameState(newGame.getState());
            setMoveHistory(["--- New Hand ---"]);
            setIsSetup(false);

            const newState = newGame.getState();
            if (newState.players[newState.currentPlayerIndex].isBot) {
                setTimeout(() => processBotTurns(newGame), 1000);
            }
        } catch (err) {
            console.error("Error initializing game:", err);
            setError("Failed to initialize game. Check settings.");
        }
    };

    const handlePlayerAction = (action: Action, amount: number = 0) => {
        try {
            if (!game || !gameState) return;
            const currentPlayer = gameState.players[gameState.currentPlayerIndex];
            if (currentPlayer.isBot) return;

            const advice = PokerBot.getFeedback(gameState, currentPlayer, action, amount);
            setFeedback(advice);

            const actionText = `You ${action}${amount > 0 ? ' $' + amount : ''}`;
            setLastAction(actionText);
            setMoveHistory((prev: string[]) => [...prev, actionText]);

            if (action === 'bet' || action === 'raise' || action === 'call') {
                triggerChipAnim(0);
            }

            game.handleAction(action, amount);
            const newState = game.getState();
            setGameState(newState);

            if (newState.stage === 'showdown' && newState.winner) {
                const winText = `--- ${newState.winner} wins $${newState.winAmount} ---`;
                setMoveHistory((prev: string[]) => [...prev, winText]);
            }

            if (newState.stage !== 'showdown' && newState.players[newState.currentPlayerIndex].isBot) {
                setTimeout(() => processBotTurns(game), 1000);
            }
        } catch (err) {
            console.error("Error handling player action:", err);
            setError("Action error. Please try again.");
        }
    };

    if (error) {
        return (
            <div className="error-screen">
                <h1>Oops!</h1>
                <p>{error}</p>
                <button onClick={() => window.location.reload()} className="primary">Refresh Page</button>
            </div>
        );
    }

    if (isSetup) {
        return <SetupScreen onStart={handleStartGame} />;
    }

    if (!gameState) return null;

    const currentPlayer = gameState.players[gameState.currentPlayerIndex];
    const isPlayerTurn = currentPlayer && !currentPlayer.isBot && gameState.stage !== 'showdown';

    return (
        <>
            <div className="main-game-area">
                <h1>AI Poker Coach</h1>

                <div className="poker-table">
                    <div className={`pot-display ${isPotBumping ? 'bump' : ''}`}>Pot: ${gameState.pot}</div>

                    {chipAnims.map((anim: ChipAnim) => (
                        <Chip
                            key={anim.id}
                            from={anim.from}
                            to={anim.to}
                            onComplete={() => setChipAnims((prev: ChipAnim[]) => prev.filter(a => a.id !== anim.id))}
                        />
                    ))}

                    {gameState.players.map((p, i) => {
                        if (i === 0) return null; // Player is bottom
                        const positions: ('top' | 'left' | 'right')[] = ['left', 'top', 'right'];
                        let pos: 'top' | 'left' | 'right' = 'top';
                        if (gameState.players.length === 2) pos = 'top';
                        else if (gameState.players.length === 3) pos = i === 1 ? 'left' : 'right';
                        else pos = positions[i - 1] || 'top';

                        return (
                            <Player
                                key={p.id}
                                player={p}
                                isActive={gameState.currentPlayerIndex === i}
                                position={pos}
                                showCards={gameState.stage === 'showdown'}
                                isDealer={gameState.dealerIndex === i}
                            />
                        );
                    })}

                    <div className="community-cards">
                        {gameState.communityCards.map((card, i) => (
                            <Card
                                key={i}
                                card={card}
                            />
                        ))}
                        {Array(5 - gameState.communityCards.length).fill(0).map((_, i) => (
                            <div key={i + 5} className="card-placeholder" style={{ width: '60px', height: '84px', border: '2px dashed rgba(255,255,255,0.2)', borderRadius: '6px' }}></div>
                        ))}
                    </div>

                    <Player
                        player={gameState.players[0]}
                        isActive={gameState.currentPlayerIndex === 0}
                        position="bottom"
                        showCards={true}
                        isDealer={gameState.dealerIndex === 0}
                    />
                </div>

                <div className="game-info">
                    <div className="last-action">{lastAction}</div>
                    {gameState.stage === 'showdown' && gameState.winner && (
                        <div className="winner-announcement">
                            <span>{gameState.winner === 'You' ? 'You win' : `${gameState.winner} wins`} ${gameState.winAmount}!</span>
                            <button onClick={startNewHand} className="primary small">Deal Next Hand</button>
                        </div>
                    )}
                </div>

                <div className="controls">
                    {isPlayerTurn && gameState.pot > 0 && gameState.stage !== 'showdown' && (
                        <>
                            <button
                                onClick={() => handlePlayerAction('fold')}
                                className="danger"
                            >
                                Fold
                            </button>
                            <button
                                onClick={() => handlePlayerAction('check')}
                                disabled={gameState.currentBet > gameState.players[0].currentBet}
                            >
                                Check
                            </button>
                            <button
                                onClick={() => handlePlayerAction('call')}
                                disabled={gameState.currentBet <= gameState.players[0].currentBet}
                            >
                                Call ${gameState.currentBet - gameState.players[0].currentBet}
                            </button>
                            <div className="raise-controls">
                                <input
                                    type="number"
                                    value={raiseAmount}
                                    onChange={(e) => setRaiseAmount(parseInt(e.target.value) || 0)}
                                    className="raise-input"
                                />
                                <button
                                    onClick={() => handlePlayerAction('raise', raiseAmount)}
                                    disabled={gameState.players[0].chips < (raiseAmount - gameState.players[0].currentBet) || raiseAmount < gameState.currentBet + (gameState.bigBlind || 20)}
                                    className="primary"
                                >
                                    Raise to ${raiseAmount}
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>

            <div className="feedback-panel">
                <div className="coach-section">
                    <h3>Coach Feedback</h3>
                    <p>{feedback}</p>
                </div>
                <div className="history-section">
                    <h3>Hand History</h3>
                    <div className="history-log">
                        {moveHistory.map((entry: string, i: number) => (
                            <div key={i} className="history-entry">{entry}</div>
                        ))}
                    </div>
                </div>
            </div>
        </>
    );
}

export default App;
