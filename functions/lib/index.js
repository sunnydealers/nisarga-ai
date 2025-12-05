"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.api = void 0;
const functions = __importStar(require("firebase-functions"));
const admin = __importStar(require("firebase-admin"));
const express_1 = __importDefault(require("express"));
// Initialize properly
admin.initializeApp();
const db = admin.database();
// --- CONFIG ---
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";
const GEMINI_MODEL = "gemini-pro";
// --- HELPERS ---
async function getNextLeadId() {
    const counterRef = db.ref("metadata/counters/leadCounter");
    const result = await counterRef.transaction((currentValue) => {
        return (currentValue || 1000) + 1;
    });
    return `lead-${String(result.snapshot.val()).padStart(4, "0")}`;
}
async function callGemini(prompt, history) {
    var _a, _b, _c, _d, _e;
    if (!GEMINI_API_KEY)
        return "AI config missing.";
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
        if (!response.ok)
            throw new Error(response.statusText);
        const data = await response.json();
        return ((_e = (_d = (_c = (_b = (_a = data.candidates) === null || _a === void 0 ? void 0 : _a[0]) === null || _b === void 0 ? void 0 : _b.content) === null || _c === void 0 ? void 0 : _c.parts) === null || _d === void 0 ? void 0 : _d[0]) === null || _e === void 0 ? void 0 : _e.text) || "No response.";
    }
    catch (e) {
        console.error("Gemini Error:", e);
        return "I'm having trouble connecting to AI right now.";
    }
}
// --- EXPRESS APP ---
const app = (0, express_1.default)();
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
app.use(express_1.default.json());
// 1. CREATE LEAD
app.post("/v1/leads", async (req, res) => {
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
    }
    catch (e) {
        console.error("Create Lead Error:", e);
        res.status(500).json({ error: "Internal Server Error" });
    }
});
// 2. SEND MESSAGE
app.post("/v1/messages", async (req, res) => {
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
        const history = [];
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
    }
    catch (e) {
        console.error("Msg Error:", e);
        res.status(500).json({ error: "Failed" });
    }
});
// 3. GET LEADS
app.get("/v1/leads", async (req, res) => {
    var _a;
    if (!((_a = req.headers.authorization) === null || _a === void 0 ? void 0 : _a.startsWith("Bearer "))) {
        res.status(403).json({ error: "Unauthorized" });
        return;
    }
    try {
        const snapshot = await db.ref("leads").orderByChild("createdAt").limitToLast(50).once("value");
        const leads = [];
        snapshot.forEach((c) => {
            leads.push(c.val());
        });
        res.status(200).json({ leads: leads.reverse() });
    }
    catch (e) {
        res.status(500).json({ error: "Fetch failed" });
    }
});
exports.api = functions.https.onRequest(app);
//# sourceMappingURL=index.js.map