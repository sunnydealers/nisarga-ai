import React, { useState, useEffect, useRef } from 'react';
import { Box, Typography, AppBar, Toolbar, Avatar } from '@mui/material';
import { ref, onValue, get } from 'firebase/database';
import { database } from '../firebase';
import { MessageBubble, type MessageProps } from '../components/MessageBubble';
import { ChatInput } from '../components/ChatInput';
import { LeadFormDialog } from '../components/LeadFormDialog';

// Base URL for API
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:5001/nisarga-ai/us-central1/api';

const ChatPage: React.FC = () => {
    const [leadId, setLeadId] = useState<string | null>(localStorage.getItem('nisarga_lead_id'));
    const [messages, setMessages] = useState<MessageProps[]>([]);
    const [modalOpen, setModalOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [leadName, setLeadName] = useState('Guest');
    const scrollBottomRef = useRef<HTMLDivElement>(null);

    // Initial check
    useEffect(() => {
        if (!leadId) {
            setModalOpen(true);
        } else {
            checkLead(leadId);
        }
    }, [leadId]);

    const checkLead = async (id: string) => {
        try {
            const leadRef = ref(database, `leads/${id}`);
            const snapshot = await get(leadRef);
            if (snapshot.exists()) {
                setLeadName(snapshot.val().name);
            } else {
                localStorage.removeItem('nisarga_lead_id');
                setLeadId(null);
                setModalOpen(true);
            }
        } catch (e) {
            console.error("Error fetching lead:", e);
        }
    };

    // Subscribe to messages
    useEffect(() => {
        if (!leadId) return;

        const messagesRef = ref(database, `leads/${leadId}/messages`);
        const unsubscribe = onValue(messagesRef, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                // RTDB returns object with keys, convert to array
                const msgs = Object.values(data) as MessageProps[];
                // Sort by createdAt usually needed as Object.values order isn't guaranteed (though valid keys are usually time-ordered if push IDs)
                msgs.sort((a, b) => (a.createdAt as any) - (b.createdAt as any));
                setMessages(msgs);
            } else {
                setMessages([]);
            }
            // Scroll to bottom
            setTimeout(() => scrollBottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
        });

        return () => unsubscribe();
    }, [leadId]);

    const handleCreateLead = async (name: string, phone: string) => {
        setLoading(true);
        try {
            const res = await fetch(`${API_BASE_URL}/v1/leads`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, phone, firstMessage: 'Hi' })
            });
            if (!res.ok) throw new Error('Failed to create lead');

            const data = await res.json();
            localStorage.setItem('nisarga_lead_id', data.leadId);
            setLeadId(data.leadId);
            setLeadName(name);
            setModalOpen(false);
        } catch (error) {
            console.error(error);
            alert("Error starting chat. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const handleSendMessage = async (text: string) => {
        if (!leadId) return;

        try {
            await fetch(`${API_BASE_URL}/v1/messages`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ leadId, text })
            });
        } catch (error) {
            console.error("Failed to send message", error);
        }
    };

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh', bgcolor: '#e5ddd5' }}>
            <AppBar position="static" elevation={1}>
                <Toolbar>
                    <Avatar sx={{ mr: 2, bgcolor: '#25D366' }}>N</Avatar>
                    <Box>
                        <Typography variant="subtitle1" sx={{ fontWeight: 600, lineHeight: 1.2 }}>
                            Nisarga
                        </Typography>
                        <Typography variant="caption" sx={{ opacity: 0.8 }}>
                            {leadId ? `Chatting as ${leadName}` : 'Business Account'}
                        </Typography>
                    </Box>
                </Toolbar>
            </AppBar>

            <Box sx={{ flex: 1, overflowY: 'auto', p: 2, display: 'flex', flexDirection: 'column' }}>
                {messages.map((msg) => (
                    <MessageBubble key={msg.id} {...msg} />
                ))}
                {messages.length === 0 && !modalOpen && (
                    <Typography variant="body2" sx={{ textAlign: 'center', mt: 4, color: 'text.secondary', bgcolor: 'rgba(255,255,255,0.6)', p: 1, borderRadius: 2, alignSelf: 'center' }}>
                        Messages are end-to-end encrypted... just kidding, but they are secure!
                    </Typography>
                )}
                <div ref={scrollBottomRef} />
            </Box>

            <ChatInput onSend={handleSendMessage} disabled={!leadId || modalOpen} />

            <LeadFormDialog
                open={modalOpen && !leadId}
                onSubmit={handleCreateLead}
                loading={loading}
            />
        </Box>
    );
};

export default ChatPage;
