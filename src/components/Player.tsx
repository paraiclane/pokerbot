import React from 'react';
import { Player as PlayerType } from '../engine/types';
import Card from './Card';

interface PlayerProps {
    player: PlayerType;
    isActive: boolean;
    position: 'top' | 'bottom' | 'left' | 'right';
    showCards: boolean;
    isDealer?: boolean;
}

const Player: React.FC<PlayerProps> = ({ player, isActive, position, showCards, isDealer }) => {
    return (
        <div className={`player-area ${position}`}>
            {isDealer && <div className="dealer-chip">D</div>}
            <div className="cards-row" style={{ display: 'flex', gap: '5px' }}>
                {player.cards.map((card, i) => (
                    <Card key={i} card={card} hidden={!showCards && !player.isFolded} />
                ))}
            </div>
            <div className={`player-info ${isActive ? 'active' : ''}`}>
                <div className="name">{player.name} {player.isBot ? '(Bot)' : '(You)'}</div>
                <div className="chips">${player.chips}</div>
                {player.currentBet > 0 && <div className="bet">Bet: ${player.currentBet}</div>}
                {player.isFolded && <div className="status">FOLDED</div>}
                {player.isAllIn && <div className="status">ALL-IN</div>}
            </div>
        </div>
    );
};

export default Player;
