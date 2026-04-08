import React from 'react';
import { Card as CardType } from '../engine/types';

interface CardProps {
    card?: CardType;
    hidden?: boolean;
}

const Card: React.FC<CardProps> = ({ card, hidden }) => {
    const isRed = card?.suit === 'hearts' || card?.suit === 'diamonds';
    const suitSymbol = card ? {
        hearts: '♥',
        diamonds: '♦',
        clubs: '♣',
        spades: '♠',
    }[card.suit] : '';

    return (
        <div className={`card-container ${hidden ? 'is-flipped' : ''}`}>
            <div className="card-inner">
                <div className={`card-front ${card?.suit} ${isRed ? 'red' : 'black'}`}>
                    <div className="rank">{card?.rank}</div>
                    <div className="suit">{suitSymbol}</div>
                    <div className="center-suit">{suitSymbol}</div>
                </div>
                <div className="card-back">
                    <div className="pattern"></div>
                </div>
            </div>
        </div>
    );
};

export default Card;
