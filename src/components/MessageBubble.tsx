import React from 'react';
import { Box, Typography, Paper } from '@mui/material';

export interface MessageProps {
    id: string;
    text: string;
    direction: 'in' | 'out'; // 'in' = user, 'out' = bot
    createdAt: any;
}

export const MessageBubble: React.FC<MessageProps> = ({ text, direction, createdAt }) => {
    const isUser = direction === 'in';

    return (
        <Box sx={{
            display: 'flex',
            justifyContent: isUser ? 'flex-end' : 'flex-start',
            mb: 1,
            px: 2
        }}>
            <Paper sx={{
                p: 1.5,
                maxWidth: '70%',
                bgcolor: isUser ? '#d9fdd3' : '#ffffff', // WhatsApp green for user
                borderRadius: 2,
                borderTopRightRadius: isUser ? 0 : 2,
                borderTopLeftRadius: !isUser ? 0 : 2,
                boxShadow: 1
            }}>
                <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>{text}</Typography>
                <Typography variant="caption" sx={{ display: 'block', textAlign: 'right', mt: 0.5, color: 'text.secondary', fontSize: '0.7rem' }}>
                    {createdAt?.toDate ? createdAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                </Typography>
            </Paper>
        </Box>
    );
};
