import React, { useState, useEffect } from 'react';
import {
    Box, Container, Typography, AppBar, Toolbar, Button, Paper, Grid, Chip, TextField
} from '@mui/material';
import { DataGrid, type GridColDef } from '@mui/x-data-grid';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { AdminChatViewer } from '../components/AdminChatViewer';

const AdminPage: React.FC = () => {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [leads, setLeads] = useState<any[]>([]);
    const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
    const [stats, setStats] = useState({ total: 0, new: 0 });

    useEffect(() => {
        const storedAuth = localStorage.getItem('nisarga_admin_auth');
        if (storedAuth === 'true') {
            setIsAuthenticated(true);
        }
    }, []);

    useEffect(() => {
        if (!isAuthenticated) return;

        // Listen to leads
        const q = query(collection(db, 'leads'), orderBy('createdAt', 'desc'));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const data = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
                createdAt: doc.data().createdAt?.toDate ? doc.data().createdAt.toDate() : new Date()
            })) as any[];
            setLeads(data);
            setStats({
                total: data.length,
                new: data.filter((l: any) => l.status === 'new').length
            });
        }, (error) => {
            console.error("Error fetching leads:", error);
        });
        return () => unsubscribe();
    }, [isAuthenticated]);

    const handleLogin = () => {
        if (username === 'admin' && password === 'password') {
            setIsAuthenticated(true);
            localStorage.setItem('nisarga_admin_auth', 'true');
        } else {
            alert("Invalid credentials");
        }
    };

    const handleLogout = () => {
        setIsAuthenticated(false);
        localStorage.removeItem('nisarga_admin_auth');
    };

    const columns: GridColDef[] = [
        { field: 'id', headerName: 'Lead ID', width: 130 },
        { field: 'name', headerName: 'Name', width: 150 },
        { field: 'phone', headerName: 'Phone', width: 150 },
        {
            field: 'status', headerName: 'Status', width: 120, renderCell: (params) => (
                <Chip label={params.value} color={params.value === 'new' ? 'primary' : 'default'} size="small" />
            )
        },
        { field: 'messageCount', headerName: 'Msgs', width: 90, type: 'number' },
        { field: 'createdAt', headerName: 'Created', width: 180, type: 'dateTime' },
        {
            field: 'actions', headerName: 'Actions', width: 150, renderCell: (params) => (
                <Button size="small" variant="outlined" onClick={() => setSelectedLeadId(params.row.id)}>
                    View Chat
                </Button>
            )
        }
    ];

    if (!isAuthenticated) {
        return (
            <Box sx={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: '#f0f2f5' }}>
                <Paper sx={{ p: 4, textAlign: 'center', width: 300 }}>
                    <Typography variant="h5" gutterBottom>Nisarga Admin</Typography>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
                        <TextField
                            label="Username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                        />
                        <TextField
                            label="Password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                        <Button variant="contained" onClick={handleLogin}>Log in</Button>
                    </Box>
                </Paper>
            </Box>
        );
    }

    return (
        <Box sx={{ height: '100vh', bgcolor: '#f5f5f5', display: 'flex', flexDirection: 'column' }}>
            <AppBar position="static" color="default" sx={{ bgcolor: 'white' }}>
                <Toolbar>
                    <Typography variant="h6" sx={{ flexGrow: 1, color: '#008069' }}>
                        Nisarga Admin
                    </Typography>
                    <Button onClick={handleLogout}>Logout</Button>
                </Toolbar>
            </AppBar>

            <Container maxWidth="xl" sx={{ mt: 4, flex: 1 }}>
                <Grid container spacing={3} sx={{ mb: 4 }}>
                    <Grid size={{ xs: 12, md: 3 }}>
                        <Paper sx={{ p: 2 }}>
                            <Typography color="textSecondary">Total Leads</Typography>
                            <Typography variant="h4">{stats.total}</Typography>
                        </Paper>
                    </Grid>
                    <Grid size={{ xs: 12, md: 3 }}>
                        <Paper sx={{ p: 2 }}>
                            <Typography color="textSecondary">New Leads</Typography>
                            <Typography variant="h4" color="primary">{stats.new}</Typography>
                        </Paper>
                    </Grid>
                </Grid>

                <Paper sx={{ height: 600, width: '100%' }}>
                    <DataGrid
                        rows={leads}
                        columns={columns}
                        initialState={{
                            pagination: {
                                paginationModel: { page: 0, pageSize: 10 },
                            },
                            sorting: {
                                sortModel: [{ field: 'createdAt', sort: 'desc' }],
                            },
                        }}
                        pageSizeOptions={[10, 20]}
                        checkboxSelection
                        disableRowSelectionOnClick
                    />
                </Paper>
            </Container>

            <AdminChatViewer leadId={selectedLeadId} onClose={() => setSelectedLeadId(null)} />
        </Box>
    );
};

export default AdminPage;
