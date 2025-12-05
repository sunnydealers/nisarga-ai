import React, { useState } from 'react';
import { Box, TextField, IconButton } from '@mui/material';
import SendIcon from '@mui/icons-material/Send';

interface ChatInputProps {
    onSend: (text: string) => void;
    disabled?: boolean;
}

export const ChatInput: React.FC<ChatInputProps> = ({ onSend, disabled }) => {
    const [text, setText] = useState('');

    const handleSend = () => {
        if (text.trim()) {
            onSend(text);
            setText('');
        }
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    return (
        <Box sx={{
            p: 2,
            bgcolor: '#f0f2f5',
            display: 'flex',
            alignItems: 'center',
            gap: 1
        }}>
            <TextField
                fullWidth
                placeholder="Type a message..."
                variant="outlined"
                size="small"
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={handleKeyPress}
                disabled={disabled}
                sx={{ bgcolor: 'white', borderRadius: 1 }}
            />
            <IconButton color="primary" onClick={handleSend} disabled={disabled || !text.trim()}>
                <SendIcon />
            </IconButton>
        </Box>
    );
};
