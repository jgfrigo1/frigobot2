
import React from 'react';

interface CardProps {
    children: React.ReactNode;
    className?: string;
    title: string;
}

const Card: React.FC<CardProps> = ({ children, className = '', title }) => {
    return (
        <div className={`bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-lg shadow-lg ${className}`}>
            <h2 className="text-xl font-semibold text-cyan-400 p-4 border-b border-gray-700">{title}</h2>
            <div className="p-4">
                {children}
            </div>
        </div>
    );
};

export default Card;
