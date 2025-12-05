import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
    palette: {
        primary: {
            main: '#008069', // WhatsApp Dark Green
            contrastText: '#ffffff',
        },
        secondary: {
            main: '#25D366', // WhatsApp Light Green (Accents)
        },
        background: {
            default: '#eae6df', // Chat background beige
            paper: '#ffffff',
        },
        text: {
            primary: '#111b21',
            secondary: '#667781'
        }
    },
    typography: {
        fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif',
    },
    shape: {
        borderRadius: 10
    },
    components: {
        MuiButton: {
            styleOverrides: {
                root: {
                    textTransform: 'none',
                    boxShadow: 'none'
                },
            },
        },
        MuiAppBar: {
            styleOverrides: {
                root: {
                    backgroundColor: '#008069'
                }
            }
        }
    },
});
