
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import ApiKeyForm from './components/ApiKeyForm';
import MetricsPanel from './components/MetricsPanel';
import TradingPanel from './components/TradingPanel';
import MonitoringPanel from './components/MonitoringPanel';
import PasswordScreen from './components/PasswordScreen';
import { deribitService } from './services/deribitService';
import type { Metrics, Position, Log, TradingConfig, Weights } from './types';

// IMPORTANT: Change this password to a secret of your choice.
const APP_PASSWORD = 'deribit-trader-2024';

const App: React.FC = () => {
    const [isAppAuthenticated, setIsAppAuthenticated] = useState(false);
    const [isConnected, setIsConnected] = useState(false);
    const [metrics, setMetrics] = useState<Metrics>({ gamma: 0, vega: 0, skew: 0, price: 0 });
    const [position, setPosition] = useState<Position | null>(null);
    const [logs, setLogs] = useState<Log[]>([]);
    const [isBotActive, setIsBotActive] = useState(false);

    const [weights, setWeights] = useState<Weights>({ gamma: 0.4, vega: 0.3, skew: 0.3 });
    const [tradingConfig, setTradingConfig] = useState<TradingConfig>({
        buyThreshold: 1.5,
        sellThreshold: -1.5,
        exposure: 100, // in USDT
        stopLossPercentage: 2,
        takeProfitPercentage: 5,
    });
    
    const tradingConfigRef = useRef(tradingConfig);
    useEffect(() => {
        tradingConfigRef.current = tradingConfig;
    }, [tradingConfig]);

    const combinedScore = useMemo(() => {
        // Scaling factors are fine-tuned for real data
        return (
            metrics.gamma * weights.gamma * 0.1 +  // Gamma proxy (volatility)
            metrics.vega * weights.vega * 0.1 + // DVOL index
            metrics.skew * weights.skew * 1 // Skew is already a potent indicator
        );
    }, [metrics, weights]);

    const addLog = useCallback((message: string) => {
        console.log(message);
        setLogs(prev => [{ timestamp: new Date(), message }, ...prev.slice(0, 199)]);
    }, []);

    const handleConnect = useCallback(async (apiKey: string, apiSecret: string) => {
        addLog('Connecting to Deribit...');
        const success = await deribitService.connect(apiKey, apiSecret);
        if (success) {
            setIsConnected(true);
            addLog('Successfully connected to Deribit.');
            deribitService.subscribeToData(setMetrics, setPosition, addLog);
        } else {
            addLog('Failed to connect. Check API keys and permissions.');
        }
    }, [addLog]);
    
    // Core Bot Logic
    useEffect(() => {
        if (!isBotActive || !isConnected) return;

        const executeTrade = () => {
            const currentPrice = metrics.price;
            if (!currentPrice) return;
            
            // Entry logic - only trigger if there's no position
            if (!position) {
                if (combinedScore > tradingConfigRef.current.buyThreshold) {
                    addLog(`BUY signal. Score: ${combinedScore.toFixed(2)} > ${tradingConfigRef.current.buyThreshold}. Placing order.`);
                    deribitService.placeOrder({
                        side: 'buy',
                        amount: tradingConfigRef.current.exposure / currentPrice,
                        price: currentPrice - 0.5, // Place limit order just below market
                    }, tradingConfigRef.current);
                } else if (combinedScore < tradingConfigRef.current.sellThreshold) {
                    addLog(`SELL signal. Score: ${combinedScore.toFixed(2)} < ${tradingConfigRef.current.sellThreshold}. Placing order.`);
                    deribitService.placeOrder({
                        side: 'sell',
                        amount: tradingConfigRef.current.exposure / currentPrice,
                        price: currentPrice + 0.5, // Place limit order just above market
                    }, tradingConfigRef.current);
                }
            }
        };

        const interval = setInterval(executeTrade, 5000); // Check for signals every 5 seconds
        return () => clearInterval(interval);

    }, [isBotActive, isConnected, combinedScore, position, metrics.price, addLog]);

    useEffect(() => {
      // Disconnect on component unmount
      return () => {
        if (isConnected) {
            deribitService.disconnect();
        }
      };
    }, [isConnected]);

    const handleLogin = (passwordAttempt: string): boolean => {
        if (passwordAttempt === APP_PASSWORD) {
            setIsAppAuthenticated(true);
            return true;
        }
        return false;
    };

    if (!isAppAuthenticated) {
        return <PasswordScreen onLogin={handleLogin} />;
    }

    return (
        <div className="min-h-screen bg-gray-900 text-gray-100 p-4 lg:p-8 font-sans">
            <header className="mb-8 text-center">
                <h1 className="text-4xl font-bold text-cyan-400">Deribit Options Greeks Bot</h1>
                <p className="text-gray-400 mt-2">Automated ETHUSDT Perpetual Trading based on Gamma, Vega, and Skew.</p>
            </header>

            {!isConnected ? (
                <div className="max-w-md mx-auto">
                    <ApiKeyForm onConnect={handleConnect} />
                </div>
            ) : (
                <main className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 flex flex-col gap-6">
                        <MetricsPanel
                            metrics={metrics}
                            weights={weights}
                            onWeightsChange={setWeights}
                            combinedScore={combinedScore}
                        />
                        <TradingPanel
                            config={tradingConfig}
                            onConfigChange={setTradingConfig}
                            isBotActive={isBotActive}
                            onToggleBot={setIsBotActive}
                        />
                    </div>
                    <div className="lg:col-span-1">
                        <MonitoringPanel position={position} logs={logs} />
                    </div>
                </main>
            )}
        </div>
    );
};

export default App;
