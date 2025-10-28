
import React, { useState } from 'react';
import Card from './ui/Card';
import Input from './ui/Input';
import Button from './ui/Button';

interface ApiKeyFormProps {
    onConnect: (apiKey: string, apiSecret: string) => void;
}

const ApiKeyForm: React.FC<ApiKeyFormProps> = ({ onConnect }) => {
    const [apiKey, setApiKey] = useState('');
    const [apiSecret, setApiSecret] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onConnect(apiKey, apiSecret);
    };

    return (
        <Card title="Connect to Deribit">
            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="p-3 bg-yellow-900/50 border border-yellow-700 rounded-md text-yellow-200 text-xs">
                    <p className="font-bold">Security Warning!</p>
                    <p className="mt-1">
                        Your API keys will be handled in the browser and will only be used for this session. They are not stored. 
                        For maximum security, it is highly recommended to use API keys with restricted permissions (trading only) and to disable them after your session.
                    </p>
                </div>
                <Input
                    label="API Key (Client ID)"
                    id="apiKey"
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="********************"
                    required
                />
                <Input
                    label="API Secret (Client Secret)"
                    id="apiSecret"
                    type="password"
                    value={apiSecret}
                    onChange={(e) => setApiSecret(e.target.value)}
                    placeholder="********************"
                    required
                />
                <div className="pt-2">
                    <Button type="submit" disabled={!apiKey || !apiSecret}>
                        Connect
                    </Button>
                </div>
            </form>
        </Card>
    );
};

export default ApiKeyForm;
