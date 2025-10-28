
import React from 'react';
import Card from './ui/Card';
import type { Position, Log } from '../types';

interface MonitoringPanelProps {
    position: Position | null;
    logs: Log[];
}

const MonitoringPanel: React.FC<MonitoringPanelProps> = ({ position, logs }) => {
    
    const getPnlColor = (pnl: number) => {
        if (pnl > 0) return 'text-green-400';
        if (pnl < 0) return 'text-red-400';
        return 'text-gray-100';
    };

    return (
        <div className="flex flex-col gap-6 h-full">
            <Card title="Position Monitoring" className="flex-shrink-0">
                {position ? (
                    <div className="space-y-2">
                        <div className={`text-2xl font-bold ${position.size > 0 ? 'text-green-500' : 'text-red-500'}`}>
                            {position.size > 0 ? 'LONG' : 'SHORT'}
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-sm">
                            <span>Size:</span><span className="font-mono text-right">{Math.abs(position.size).toFixed(4)} ETH</span>
                            <span>Entry Price:</span><span className="font-mono text-right">${position.entryPrice.toFixed(2)}</span>
                            <span>Mark Price:</span><span className="font-mono text-right">${position.markPrice.toFixed(2)}</span>
                            <span>Unrealized P/L:</span>
                            <span className={`font-mono text-right font-bold ${getPnlColor(position.pnl)}`}>
                                ${position.pnl.toFixed(2)}
                            </span>
                        </div>
                    </div>
                ) : (
                    <div className="text-center py-8 text-gray-400">
                        No open positions.
                    </div>
                )}
            </Card>

            <Card title="Activity Log" className="flex-grow flex flex-col min-h-0">
                <div className="overflow-y-auto h-[32rem] pr-2">
                    <ul className="space-y-2">
                        {logs.map((log, index) => (
                            <li key={index} className="text-xs text-gray-300 flex">
                                <span className="text-gray-500 mr-2">{log.timestamp.toLocaleTimeString()}</span>
                                <span className="flex-1 font-mono">{log.message}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            </Card>
        </div>
    );
};

export default MonitoringPanel;
