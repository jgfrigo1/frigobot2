
import React, { useState } from 'react';
import Card from './ui/Card';
import Input from './ui/Input';
import Button from './ui/Button';

interface PasswordScreenProps {
    onLogin: (passwordAttempt: string) => boolean;
}

const PasswordScreen: React.FC<PasswordScreenProps> = ({ onLogin }) => {
    const [passwordAttempt, setPasswordAttempt] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const success = onLogin(passwordAttempt);
        if (!success) {
            setError('Incorrect password. Please try again.');
            setPasswordAttempt('');
        }
    };

    return (
        <div className="min-h-screen bg-gray-900 text-gray-100 flex items-center justify-center p-4">
            <div className="max-w-md w-full">
                <Card title="Bot Access Required">
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <p className="text-sm text-gray-400">
                            Enter the password to access the trading bot interface.
                        </p>
                         <div className="p-3 bg-yellow-900/50 border border-yellow-700 rounded-md text-yellow-200 text-xs">
                            <p className="font-bold">Security Notice</p>
                            <p className="mt-1">
                                This password protection runs in your browser and is intended to prevent casual, unauthorized access. It is not a substitute for a secure, server-based authentication system.
                            </p>
                        </div>
                        <Input
                            label="Password"
                            id="password"
                            type="password"
                            value={passwordAttempt}
                            onChange={(e) => setPasswordAttempt(e.target.value)}
                            placeholder="••••••••••••"
                            required
                            autoFocus
                        />
                        {error && <p className="text-sm text-red-400">{error}</p>}
                        <div className="pt-2">
                            <Button type="submit" disabled={!passwordAttempt}>
                                Unlock
                            </Button>
                        </div>
                    </form>
                </Card>
            </div>
        </div>
    );
};

export default PasswordScreen;
