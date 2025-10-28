import type { Metrics, Position, Order, TradingConfig } from '../types';

// Main class to interact with Deribit API
class DeribitService {
    private ws: WebSocket | null = null;
    private apiKey = '';
    private apiSecret = '';
    private rpcRequestId = 1;
    private pendingRequests = new Map<number, (response: any, error?: any) => void>();
    private isAuthenticating = false;
    private isAuthenticated = false;

    // Callbacks
    private onMetricsUpdate: (metrics: Metrics) => void = () => {};
    private onPositionUpdate: (position: Position | null) => void = () => {};
    private onLog: (message: string) => void = () => {};

    private metrics: Metrics = { gamma: 0, vega: 0, skew: 0, price: 0 };
    private priceHistory: { time: number, price: number }[] = [];
    private nearestExpiry = '';
    // FIX: Use `number[]` for timer IDs in a browser environment instead of `NodeJS.Timeout`.
    private timers: number[] = [];


    // --- Public Methods ---

    public async connect(apiKey: string, apiSecret: string): Promise<boolean> {
        this.apiKey = apiKey;
        this.apiSecret = apiSecret;
        const DERIBIT_URL = 'wss://www.deribit.com/ws/api/v2';

        return new Promise((resolve) => {
            if (this.ws && this.ws.readyState === WebSocket.OPEN) {
                resolve(true);
                return;
            }

            this.ws = new WebSocket(DERIBIT_URL);

            this.ws.onopen = async () => {
                this.onLog('WebSocket connection opened.');
                this.setHeartbeat();
                try {
                    await this.authenticate();
                    resolve(true);
                } catch (error) {
                    this.onLog(`Authentication failed: ${error}`);
                    resolve(false);
                }
            };

            this.ws.onmessage = (event) => this.handleMessage(event);

            this.ws.onerror = (error) => {
                console.error('WebSocket Error:', error);
                this.onLog('WebSocket connection error.');
                this.cleanup();
                 if (!this.isAuthenticated) resolve(false);
            };

            this.ws.onclose = () => {
                this.onLog('WebSocket connection closed.');
                this.cleanup();
                this.isAuthenticated = false;
            };
        });
    }

    public async subscribeToData(
        onMetricsUpdate: (metrics: Metrics) => void,
        onPositionUpdate: (position: Position | null) => void,
        onLog: (message: string) => void
    ) {
        this.onMetricsUpdate = onMetricsUpdate;
        this.onPositionUpdate = onPositionUpdate;
        this.onLog = onLog;

        await this.findNearestExpiry();
        this.pollSkew();

        const channels = [
            'ticker.ETH-PERPETUAL.100ms',
            'deribit_volatility_index.eth_dvol',
            `user.portfolio.eth`,
        ];

        try {
            await this.sendRequest('private/subscribe', { channels });
            this.onLog('Subscribed to live market data feeds.');
        } catch (error) {
            this.onLog(`Failed to subscribe to channels: ${error}`);
        }
    }

    public async placeOrder(order: Order, config: TradingConfig) {
        if (!this.isAuthenticated) {
            this.onLog("Cannot place order: Not authenticated.");
            return;
        }

        const { stopLossPercentage, takeProfitPercentage, exposure } = config;
        const entryPrice = order.price;
        
        let stopLossPrice, takeProfitPrice;
        if (order.side === 'buy') {
            stopLossPrice = entryPrice * (1 - stopLossPercentage / 100);
            takeProfitPrice = entryPrice * (1 + takeProfitPercentage / 100);
        } else { // sell
            stopLossPrice = entryPrice * (1 + stopLossPercentage / 100);
            takeProfitPrice = entryPrice * (1 - takeProfitPercentage / 100);
        }

        const params = {
            instrument_name: 'ETH-PERPETUAL',
            amount: exposure,
            type: 'limit',
            price: entryPrice,
            post_only: true, // Ensure it's a limit order (maker)
            take_profit: takeProfitPrice.toFixed(1), // Deribit requires 1 decimal for ETH perp
            stop_loss: stopLossPrice.toFixed(1),
        };

        const method = order.side === 'buy' ? 'private/buy' : 'private/sell';
        
        this.onLog(`Placing ${order.side.toUpperCase()} limit order for ${exposure} USDT at ${entryPrice.toFixed(2)}.`);
        try {
            const result = await this.sendRequest(method, params);
            if (result.order) {
                this.onLog(`Order placed successfully. Order ID: ${result.order.order_id}`);
            } else {
                 this.onLog(`Order placement might have failed. Response: ${JSON.stringify(result)}`);
            }
        } catch (error: any) {
            this.onLog(`Error placing order: ${error.message}`);
        }
    }

    public disconnect() {
        this.ws?.close();
        this.cleanup();
    }
    

    // --- Private Methods ---

    private async authenticate() {
        if (this.isAuthenticating || this.isAuthenticated) return;
        this.isAuthenticating = true;

        const nonce = Date.now().toString();
        const timestamp = Date.now();
        
        const signature = await this.createSignature(timestamp, nonce);

        try {
            await this.sendRequest('public/auth', {
                grant_type: 'client_signature',
                client_id: this.apiKey,
                timestamp,
                signature,
                nonce,
            });
            this.onLog('Authentication successful.');
            this.isAuthenticated = true;
        } finally {
            this.isAuthenticating = false;
        }
    }

    private async createSignature(timestamp: number, nonce: string): Promise<string> {
        const data = `${timestamp}\n${nonce}\n`;
        const encoder = new TextEncoder();
        const keyData = encoder.encode(this.apiSecret);
        const dataToSign = encoder.encode(data);

        const key = await crypto.subtle.importKey(
            'raw', keyData, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
        );
        const signatureBuffer = await crypto.subtle.sign('HMAC', key, dataToSign);
        
        return Array.from(new Uint8Array(signatureBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
    }

    private handleMessage(event: MessageEvent) {
        const response = JSON.parse(event.data);

        if (response.method === 'subscription') {
            this.handleNotification(response.params);
        } else if (response.id) {
            const callback = this.pendingRequests.get(response.id);
            if (callback) {
                if (response.error) {
                    callback(null, response.error);
                } else {
                    callback(response.result);
                }
                this.pendingRequests.delete(response.id);
            }
        } else if (response.method === 'heartbeat' && response.params.type === 'test_request') {
            this.sendRequest('public/test', {});
        }
    }

    private handleNotification(notification: { channel: string; data: any; }) {
        const { channel, data } = notification;

        if (channel.startsWith('ticker.ETH-PERPETUAL')) {
            this.metrics.price = data.mark_price;
            this.updateGammaProxy(data.mark_price);
        } else if (channel.startsWith('deribit_volatility_index.eth_dvol')) {
            this.metrics.vega = data.volatility;
        } else if (channel.startsWith('user.portfolio.eth')) {
            this.updatePositionFromPortfolio(data);
        }
        
        this.onMetricsUpdate({ ...this.metrics });
    }

    private updatePositionFromPortfolio(portfolio: any) {
        const perpPosition = portfolio.positions.find((p: any) => p.instrument_name === 'ETH-PERPETUAL');
        if (perpPosition && Math.abs(perpPosition.size) > 0) {
            const position: Position = {
                size: perpPosition.size / perpPosition.mark_price, // Convert size from USDT to ETH
                entryPrice: perpPosition.average_price,
                markPrice: perpPosition.mark_price,
                pnl: perpPosition.floating_profit_loss,
            };
            this.onPositionUpdate(position);
        } else {
            this.onPositionUpdate(null);
        }
    }

    private updateGammaProxy(price: number) {
        const now = Date.now();
        this.priceHistory.push({ time: now, price });
        // Keep history for the last 5 minutes
        this.priceHistory = this.priceHistory.filter(p => now - p.time < 5 * 60 * 1000);

        if (this.priceHistory.length < 2) {
            this.metrics.gamma = 0;
            return;
        }
        
        const returns = [];
        for (let i = 1; i < this.priceHistory.length; i++) {
            const logReturn = Math.log(this.priceHistory[i].price / this.priceHistory[i - 1].price);
            returns.push(logReturn);
        }
        
        const meanReturn = returns.reduce((a, b) => a + b, 0) / returns.length;
        const variance = returns.reduce((a, b) => a + Math.pow(b - meanReturn, 2), 0) / returns.length;
        const stdDev = Math.sqrt(variance);

        // Annualize and scale to get a useful number
        const annualizedVolatility = stdDev * Math.sqrt(this.priceHistory.length) * 100;
        this.metrics.gamma = annualizedVolatility;
    }

    private async findNearestExpiry() {
        const instruments: any[] = await this.sendRequest('public/get_instruments', { currency: 'ETH', kind: 'option', expired: false });
        const expiries = [...new Set(instruments.map(i => i.expiration_timestamp))];
        const now = Date.now();
        const nearest = expiries.sort((a,b) => a-b).find(e => e > now);

        if (nearest) {
            const date = new Date(nearest);
            const day = date.getUTCDate();
            const month = date.toLocaleString('en-US', { month: 'short' }).toUpperCase();
            const year = date.getUTCFullYear().toString().slice(-2);
            this.nearestExpiry = `${day}${month}${year}`;
            this.onLog(`Found nearest expiry for skew: ${this.nearestExpiry}`);
        }
    }

    private async pollSkew() {
        if (!this.nearestExpiry) return;
        try {
            const skewData = await this.sendRequest('public/get_volatility_skew', { instrument_name: `ETH-${this.nearestExpiry}` });
            if (skewData && skewData.skew_25d) {
                this.metrics.skew = skewData.skew_25d;
                this.onMetricsUpdate({ ...this.metrics });
            }
        } catch (error) {
            // It might fail if expiry is too close, just ignore
        } finally {
            const timer = setTimeout(() => this.pollSkew(), 60000); // Poll every minute
            this.timers.push(timer);
        }
    }

    private sendRequest(method: string, params: any): Promise<any> {
        return new Promise((resolve, reject) => {
            if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
                reject('WebSocket is not connected.');
                return;
            }
            const id = this.rpcRequestId++;
            const request = {
                jsonrpc: '2.0',
                id,
                method,
                params,
            };
            this.ws.send(JSON.stringify(request));
            this.pendingRequests.set(id, (response, error) => {
                if(error) reject(error);
                else resolve(response);
            });
        });
    }

    private setHeartbeat() {
        const timer = setInterval(() => {
            if (this.ws?.readyState === WebSocket.OPEN) {
                this.sendRequest('public/set_heartbeat', { interval: 10 });
            }
        }, 10000);
        this.timers.push(timer);
    }
    
    private cleanup() {
        // FIX: Remove `as any` cast as `timers` is now correctly typed as `number[]`.
        this.timers.forEach(timer => clearInterval(timer));
        this.timers = [];
        this.pendingRequests.forEach((cb, id) => {
            cb(null, 'Connection closed');
            this.pendingRequests.delete(id);
        });
    }
}


export const deribitService = new DeribitService();