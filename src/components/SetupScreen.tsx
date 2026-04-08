import React, { useState } from 'react';

interface SetupScreenProps {
    onStart: (settings: {
        numPlayers: number;
        startingChips: number;
        smallBlind: number;
        bigBlind: number;
    }) => void;
}

const SetupScreen: React.FC<SetupScreenProps> = ({ onStart }) => {
    const [numPlayers, setNumPlayers] = useState(4);
    const [startingChips, setStartingChips] = useState(1000);
    const [smallBlind, setSmallBlind] = useState(10);
    const [bigBlind, setBigBlind] = useState(20);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onStart({ numPlayers, startingChips, smallBlind, bigBlind });
    };

    return (
        <div className="setup-screen">
            <div className="setup-card">
                <h1>Game Setup</h1>
                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>Number of Players (2-4)</label>
                        <input
                            type="range"
                            min="2"
                            max="4"
                            value={numPlayers}
                            onChange={(e) => setNumPlayers(parseInt(e.target.value))}
                        />
                        <span className="value">{numPlayers}</span>
                    </div>

                    <div className="form-group">
                        <label>Starting Chips ($)</label>
                        <input
                            type="number"
                            value={startingChips}
                            onChange={(e) => setStartingChips(parseInt(e.target.value))}
                        />
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label>Small Blind ($)</label>
                            <input
                                type="number"
                                value={smallBlind}
                                onChange={(e) => setSmallBlind(parseInt(e.target.value))}
                            />
                        </div>
                        <div className="form-group">
                            <label>Big Blind ($)</label>
                            <input
                                type="number"
                                value={bigBlind}
                                onChange={(e) => setBigBlind(parseInt(e.target.value))}
                            />
                        </div>
                    </div>

                    <button type="submit" className="primary large">Start Game</button>
                </form>
            </div>
        </div>
    );
};

export default SetupScreen;
