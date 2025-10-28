
export interface Metrics {
    gamma: number;
    vega: number;
    skew: number;
    price: number;
}

export interface Weights {
    gamma: number;
    vega: number;
    skew: number;
}

export interface TradingConfig {
    buyThreshold: number;
    sellThreshold: number;
    exposure: number;
    stopLossPercentage: number;
    takeProfitPercentage: number;
}

export interface Position {
    size: number; // positive for long, negative for short
    entryPrice: number;
    markPrice: number;
    pnl: number;
}

export interface Log {
    timestamp: Date;
    message: string;
}

export interface Order {
    side: 'buy' | 'sell';
    amount: number;
    price: number;
}
