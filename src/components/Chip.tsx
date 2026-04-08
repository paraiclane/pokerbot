import React, { useEffect, useState } from 'react';

interface ChipProps {
    from: { x: number, y: number };
    to: { x: number, y: number };
    onComplete: () => void;
}

const Chip: React.FC<ChipProps> = ({ from, to, onComplete }) => {
    const [pos, setPos] = useState(from);

    useEffect(() => {
        const timer = setTimeout(() => {
            setPos(to);
        }, 50);

        const completeTimer = setTimeout(onComplete, 700);
        return () => {
            clearTimeout(timer);
            clearTimeout(completeTimer);
        };
    }, [to, onComplete]);

    return (
        <div
            className="chip-animation"
            style={{
                left: `${pos.x}px`,
                top: `${pos.y}px`,
                transform: pos === to ? 'scale(0.5)' : 'scale(1)'
            }}
        />
    );
};

export default Chip;
