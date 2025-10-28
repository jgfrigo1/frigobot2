
import React from 'react';
import Card from './ui/Card';
import Input from './ui/Input';
import { PowerIcon } from './icons/PowerIcon';
import type { TradingConfig } from '../types';

interface TradingPanelProps {
    config: TradingConfig;
    onConfigChange: (config: TradingConfig) => void;
    isBotActive: boolean;
    onToggleBot: (isActive: boolean) => void;
}

const TradingPanel: React.FC<TradingPanelProps> = ({ config, onConfigChange, isBotActive, onToggleBot }) => {
    
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        onConfigChange({
            ...config,
            [e.target.name]: parseFloat(e.target.value) || 0,
        });
    };

    return (
        <Card title="Trading Configuration">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Triggers */}
                <div className="space-y-4">
                    <h3 className="font-semibold text-lg text-gray-200">Triggers</h3>
                    <Input label="Buy Signal Threshold" id="buyThreshold" name="buyThreshold" type="number" value={config.buyThreshold} onChange={handleChange} />
                    <Input label="Sell Signal Threshold" id="sellThreshold" name="sellThreshold" type="number" value={config.sellThreshold} onChange={handleChange} />
                </div>

                {/* Risk Management */}
                <div className="space-y-4">
                    <h3 className="font-semibold text-lg text-gray-200">Risk Management</h3>
                    <Input label="Exposure (USDT)" id="exposure" name="exposure" type="number" value={config.exposure} onChange={handleChange} />
                    <Input label="Stop Loss (%)" id="stopLossPercentage" name="stopLossPercentage" type="number" value={config.stopLossPercentage} onChange={handleChange} />
                    <Input label="Take Profit (%)" id="takeProfitPercentage" name="takeProfitPercentage" type="number" value={config.takeProfitPercentage} onChange={handleChange} />
                </div>
                
                {/* Bot Control */}
                <div className="flex flex-col items-center justify-center bg-gray-900 p-4 rounded-lg">
                    <h3 className="font-semibold text-lg text-gray-200 mb-4">Bot Control</h3>
                    <button
                        onClick={() => onToggleBot(!isBotActive)}
                        className={`w-24 h-24 rounded-full flex items-center justify-center transition-all duration-300
                            ${isBotActive ? 'bg-red-500/30 text-red-400 hover:bg-red-500/50 shadow-red-500/50' : 'bg-green-500/30 text-green-400 hover:bg-green-500/50 shadow-green-500/50'}
                            shadow-lg border ${isBotActive ? 'border-red-400' : 'border-green-400'}`}
                    >
                        <PowerIcon className="w-12 h-12" />
                    </button>
                    <span className={`mt-4 font-bold ${isBotActive ? 'text-red-400' : 'text-green-400'}`}>
                        {isBotActive ? 'BOT ACTIVE' : 'BOT INACTIVE'}
                    </span>
                </div>
            </div>
        </Card>
    );
};

export default TradingPanel;
