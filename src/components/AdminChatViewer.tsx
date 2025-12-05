import React, { useState, useEffect, useRef } from 'react';
import { Drawer, Box, Typography, TextField, Button, IconButton, Divider } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { ref, onValue } from 'firebase/database';
import { database } from '../firebase';
import { MessageBubble, type MessageProps } from './MessageBubble';

interface AdminChatViewerProps {
    leadId: string | null;
    onClose: () => void;
}

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:5001/nisarga-ai/us-central1/api';

export const AdminChatViewer: React.FC<AdminChatViewerProps> = ({ leadId, onClose }) => {
    const [messages, setMessages] = useState<MessageProps[]>([]);
    const [replyText, setReplyText] = useState('');
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!leadId) {
            setMessages([]);
            return;
        }

        const messagesRef = ref(database, `leads/${leadId}/messages`);
        const unsubscribe = onValue(messagesRef, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                const msgs = Object.values(data) as MessageProps[];
                msgs.sort((a, b) => (a.createdAt as any) - (b.createdAt as any));
                setMessages(msgs);
            } else {
                setMessages([]);
            }
            setTimeout(() => scrollRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
        });

        return () => unsubscribe();
    }, [leadId]);

    const handleSendReply = async () => {
        if (!leadId || !replyText.trim()) return;

        try {
            await fetch(`${API_BASE_URL}/v1/messages`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ leadId, text: replyText })
            });
            setReplyText('');
        } catch (error) {
            console.error("Error sending reply", error);
            alert("Failed to send reply");
        }
    };

    return (
        <Drawer anchor="right" open={!!leadId} onClose={onClose} PaperProps={{ sx: { width: 400 } }}>
            <Box sx={{ p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #ddd' }}>
                <Typography variant="h6">Chat History</Typography>
                <IconButton onClick={onClose}><CloseIcon /></IconButton>
            </Box>

            <Box sx={{ flex: 1, bgcolor: '#e5ddd5', p: 2, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
                {messages.map(msg => (
                    <MessageBubble key={msg.id} {...msg} />
                ))}
                <div ref={scrollRef} />
            </Box>

            <Divider />
            <Box sx={{ p: 2, bgcolor: 'white' }}>
                <TextField
                    fullWidth
                    size="small"
                    placeholder="Type a reply..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    multiline
                    maxRows={3}
                />
                <Button
                    variant="contained"
                    fullWidth
                    sx={{ mt: 1 }}
                    disabled={!replyText.trim()}
                    onClick={handleSendReply}
                >
                    Send Reply
                </Button>
            </Box>
        </Drawer>
    );
};
