import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import express, { Request, Response } from "express";


// Initialize properly
admin.initializeApp();
const db = admin.database();

// --- CONFIG ---
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";
const GEMINI_MODEL = "gemini-pro";

// --- HELPERS ---
async function getNextLeadId(): Promise<string> {
    const counterRef = db.ref("metadata/counters/leadCounter");
    const result = await counterRef.transaction((currentValue) => {
        return (currentValue || 1000) + 1;
    });
    return `lead-${String(result.snapshot.val()).padStart(4, "0")}`;
}

async function callGemini(prompt: string, history: any[]): Promise<string> {
    if (!GEMINI_API_KEY) return "AI config missing.";

    try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

        const contents = [
            ...history.map((m) => ({
                role: m.direction === "in" ? "user" : "model",
                parts: [{ text: m.text }],
            })),
            { role: "user", parts: [{ text: prompt }] },
        ];

        const response = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                contents,
                generationConfig: { maxOutputTokens: 200 },
            }),
        });

        if (!response.ok) throw new Error(response.statusText);

        const data = await response.json();
        return data.candidates?.[0]?.content?.parts?.[0]?.text || "No response.";
    } catch (e) {
        console.error("Gemini Error:", e);
        return "I'm having trouble connecting to AI right now.";
    }
}

// --- EXPRESS APP ---
const app = express();

// Manual CORS to fix emulator issues
app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept, Authorization");
    res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");

    if (req.method === "OPTIONS") {
        res.status(204).send("");
        return;
    }
    next();
});

app.use(express.json());

// 1. CREATE LEAD
app.post("/v1/leads", async (req: Request, res: Response) => {
    try {
        const { name, phone, firstMessage } = req.body;
        if (!name || !phone) {
            res.status(400).json({ error: "Name and phone required" });
            return;
        }

        const leadId = await getNextLeadId();
        const now = Date.now();
        const leadRef = db.ref(`leads/${leadId}`);

        await leadRef.set({
            id: leadId,
            name,
            phone,
            source: "webchat",
            status: "new",
            createdAt: now,
            updatedAt: now,
            messageCount: firstMessage ? 1 : 0
        });

        if (firstMessage) {
            const msgRef = leadRef.child("messages").push();
            await msgRef.set({
                id: msgRef.key,
                direction: "in",
                text: firstMessage,
                createdAt: now,
                status: "delivered"
            });
        }

        res.status(201).json({ leadId, message: "Lead created" });
    } catch (e) {
        console.error("Create Lead Error:", e);
        res.status(500).json({ error: "Internal Server Error" });
    }
});

// 2. SEND MESSAGE
app.post("/v1/messages", async (req: Request, res: Response) => {
    try {
        const { leadId, text } = req.body;
        if (!leadId || !text) {
            res.status(400).json({ error: "Missing fields" });
            return;
        }

        const leadRef = db.ref(`leads/${leadId}`);
        const messagesRef = leadRef.child("messages");
        const now = Date.now();

        // 1. User Message
        const userMsgRef = messagesRef.push();
        await userMsgRef.set({
            id: userMsgRef.key,
            direction: "in",
            text,
            createdAt: now,
            status: "delivered"
        });

        await leadRef.transaction((data) => {
            if (data) {
                data.updatedAt = now;
                data.messageCount = (data.messageCount || 0) + 1;
            }
            return data;
        });

        // 2. Context
        // Use limited local history fetch concept if needed, or simplistic
        const snapshot = await messagesRef.orderByChild("createdAt").limitToLast(10).once("value");
        const history: any[] = [];
        snapshot.forEach((c) => {
            history.push(c.val());
        });

        const context = history.filter(m => m.id !== userMsgRef.key);

        // 3. Gemini
        const botText = await callGemini(text, context);

        // 4. Bot Message
        const botMsgRef = messagesRef.push();
        await botMsgRef.set({
            id: botMsgRef.key,
            direction: "out",
            text: botText,
            createdAt: Date.now(),
            status: "sent"
        });

        await leadRef.transaction((data) => {
            if (data) {
                data.updatedAt = Date.now();
                data.messageCount = (data.messageCount || 0) + 1;
            }
            return data;
        });

        res.status(201).json({
            userMessageId: userMsgRef.key,
            botMessageId: botMsgRef.key,
            botResponse: botText
        });

    } catch (e) {
        console.error("Msg Error:", e);
        res.status(500).json({ error: "Failed" });
    }
});

// 3. GET LEADS
app.get("/v1/leads", async (req: Request, res: Response) => {
    if (!req.headers.authorization?.startsWith("Bearer ")) {
        res.status(403).json({ error: "Unauthorized" });
        return;
    }
    try {
        const snapshot = await db.ref("leads").orderByChild("createdAt").limitToLast(50).once("value");
        const leads: any[] = [];
        snapshot.forEach((c) => {
            leads.push(c.val());
        });
        res.status(200).json({ leads: leads.reverse() });
    } catch (e) {
        res.status(500).json({ error: "Fetch failed" });
    }
});

export const api = functions.https.onRequest(app);
