import React, { useState } from 'react';
import {
    Dialog, DialogTitle, DialogContent, DialogContentText,
    TextField, DialogActions, Button, Box
} from '@mui/material';

interface LeadFormDialogProps {
    open: boolean;
    onSubmit: (name: string, phone: string) => void;
    loading: boolean;
}

export const LeadFormDialog: React.FC<LeadFormDialogProps> = ({ open, onSubmit, loading }) => {
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');

    const handleSubmit = () => {
        if (name && phone) {
            onSubmit(name, phone);
        }
    };

    return (
        <Dialog open={open} disableEscapeKeyDown>
            <DialogTitle>Welcome to Nisarga - Sree Rama Infra & Developers</DialogTitle>
            <DialogContent>
                <DialogContentText sx={{ mb: 2 }}>
                    Please provide your name and phone number to start the chat.
                </DialogContentText>
                <Box component="form" sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <TextField
                        autoFocus
                        label="Name"
                        fullWidth
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        variant="outlined"
                    />
                    <TextField
                        label="Phone Number"
                        fullWidth
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        variant="outlined"
                        placeholder="+91..."
                    />
                </Box>
            </DialogContent>
            <DialogActions>
                <Button onClick={handleSubmit} variant="contained" disabled={loading || !name || !phone}>
                    {loading ? 'Starting...' : 'Start Chat'}
                </Button>
            </DialogActions>
        </Dialog>
    );
};
