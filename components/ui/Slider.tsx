
import React from 'react';

interface SliderProps {
    label: string;
    value: number;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    min?: number;
    max?: number;
    step?: number;
}

const Slider: React.FC<SliderProps> = ({ label, value, onChange, min = 0, max = 1, step = 0.01 }) => {
    return (
        <div>
            <label className="block text-sm font-medium text-gray-300 mb-1 flex justify-between">
                <span>{label}</span>
                <span>{(value * 100).toFixed(0)}%</span>
            </label>
            <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={value}
                onChange={onChange}
                className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer range-thumb"
            />
             <style>{`
                .range-thumb::-webkit-slider-thumb {
                    -webkit-appearance: none;
                    appearance: none;
                    width: 16px;
                    height: 16px;
                    background: #22d3ee; /* cyan-400 */
                    border-radius: 50%;
                    cursor: pointer;
                }
                .range-thumb::-moz-range-thumb {
                    width: 16px;
                    height: 16px;
                    background: #22d3ee;
                    border-radius: 50%;
                    cursor: pointer;
                }
            `}</style>
        </div>
    );
};

export default Slider;
