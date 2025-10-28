
import React from 'react';
import Card from './ui/Card';
import Slider from './ui/Slider';
import type { Metrics, Weights } from '../types';

interface MetricsPanelProps {
    metrics: Metrics;
    weights: Weights;
    onWeightsChange: (weights: Weights) => void;
    combinedScore: number;
}

const MetricDisplay: React.FC<{ label: string; value: string | number; colorClass: string }> = ({ label, value, colorClass }) => (
    <div className="bg-gray-900 p-4 rounded-lg text-center">
        <div className="text-sm text-gray-400">{label}</div>
        <div className={`text-2xl font-bold ${colorClass}`}>{value}</div>
    </div>
);

const MetricsPanel: React.FC<MetricsPanelProps> = ({ metrics, weights, onWeightsChange, combinedScore }) => {
    
    const handleWeightChange = (key: keyof Weights, value: string) => {
        const newWeights = { ...weights, [key]: parseFloat(value) };
        const total = Object.values(newWeights).reduce((sum, v) => sum + v, 0);
        
        // Normalize weights so they sum to 1
        if (total > 0) {
            const normalizedWeights: Weights = {
                gamma: newWeights.gamma / total,
                vega: newWeights.vega / total,
                skew: newWeights.skew / total,
            };
            onWeightsChange(normalizedWeights);
        }
    };

    const getScoreColor = (score: number) => {
        if (score > 1) return 'text-green-400';
        if (score < -1) return 'text-red-400';
        return 'text-gray-100';
    };

    return (
        <Card title="Live Metrics">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <MetricDisplay label="ETH-PERPETUAL" value={`$${metrics.price.toFixed(2)}`} colorClass="text-cyan-400" />
                <MetricDisplay label="Gamma" value={metrics.gamma.toFixed(4)} colorClass="text-gray-100" />
                <MetricDisplay label="Vega" value={metrics.vega.toFixed(2)} colorClass="text-gray-100" />
                <MetricDisplay label="25d Skew" value={`${metrics.skew.toFixed(2)}%`} colorClass="text-gray-100" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-gray-200">Driver Weights</h3>
                    <Slider label="Gamma Weight" value={weights.gamma} onChange={e => handleWeightChange('gamma', e.target.value)} />
                    <Slider label="Vega Weight" value={weights.vega} onChange={e => handleWeightChange('vega', e.target.value)} />
                    <Slider label="Skew Weight" value={weights.skew} onChange={e => handleWeightChange('skew', e.target.value)} />
                </div>
                <div className="text-center bg-gray-900 p-6 rounded-lg">
                    <h3 className="text-lg font-semibold text-gray-400 mb-2">Combined Signal Score</h3>
                    <p className={`text-5xl font-bold tracking-tighter ${getScoreColor(combinedScore)}`}>
                        {combinedScore.toFixed(2)}
                    </p>
                </div>
            </div>
        </Card>
    );
};

export default MetricsPanel;
