# 🎯 WINGO MASTER - Smart Hybrid System

Advanced prediction tool with **Gemini FREE API** + **Local Engine Fallback**

## ✨ How It Works

```
┌─────────────────────────────────────────┐
│           SMART HYBRID FLOW             │
└─────────────────────────────────────────┘
                    │
                    ▼
        ┌──────────────────┐
        │  Try Gemini API  │ (FREE - 1500/day)
        └──────────────────┘
                    │
         ┌──────────┴──────────┐
         │                     │
    ✅ SUCCESS            ❌ QUOTA/ERROR
         │                     │
         ▼                     ▼
   Use Gemini AI        Use Local Engine
    Prediction         (100% Offline)
         │                     │
         └──────────┬──────────┘
                    │
                    ▼
            Show to User
```

## 🆓 Gemini FREE Tier

| Feature | Limit |
|---------|-------|
| Daily Requests | **1,500/day** |
| Per Minute | 15 requests |
| Cost | **$0 FREE** |
| Credit Card | ❌ Not needed |

## 🚀 Setup (3 Steps)

### Step 1: Install
```bash
npm install
```

### Step 2: Get FREE Gemini API Key

1. Go to: **https://aistudio.google.com/apikey**
2. Sign in with Google account
3. Click **"Create API Key"**
4. Copy the key

### Step 3: Add API Key

Edit `.env.local`:
```env
GEMINI_API_KEY=AIzaSy...your_key_here
```

### Step 4: Run
```bash
npm run dev
```

Open: **http://localhost:3000**

## 📁 Project Structure

```
app/
├── api/
│   └── predict/
│       └── route.ts    ← Gemini API + Fallback logic
├── globals.css
├── layout.tsx
└── page.tsx            ← Main UI
```

## 🔄 Auto-Fallback System

| Situation | What Happens |
|-----------|--------------|
| Normal | Uses Gemini AI (FREE) |
| Quota exceeded | Auto-switches to Local Engine |
| API error | Uses Local Engine |
| No API key | Uses Local Engine |
| Next day | Auto-recovers to Gemini |

## 🧠 Local Pattern Engine

When Gemini unavailable, Local Engine uses:
- **Streak Analysis** - Detects consecutive patterns
- **Oscillation Detection** - Alternating BIG/SMALL
- **Mean Reversion** - Cluster analysis
- **100% Offline** - No internet needed

## 🎮 How to Use

1. Open **LIVE FEED** tab to watch game
2. Note the result number (0-9)
3. Click the number button
4. Press **SYNC & PREDICT**
5. Get AI prediction for next round

## ⚠️ Disclaimer

For educational purposes only. Gambling outcomes are random.

---

**Made with ❤️ | Gemini FREE + Smart Fallback**
