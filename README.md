# Jayu – Appointment Booking & Video Consultation Platform

A modern, fully functional full-stack web platform built for **Jayu (Age: 20)** featuring private WebRTC 1-on-1 video consultations, audio calls, direct private messaging, a public community group chat, and manual UPI payment verification.

---

## 🌟 Highlights & Capabilities

- 🎯 **Only Two User Roles**:
  - **Role 1: Model / Host (Jayu, Age: 20)**: Full dashboard to manage bookings, verify UPI payments, edit services & prices, host audio/video consultations, and manage chats.
  - **Role 2: Client**: Register/login, browse rates, book appointments, make UPI payments, upload screenshot proofs, participate in the public group chat, message Jayu privately, and attend private WebRTC calls.
- 🎨 **Modern Dark Luxury UI**: Black and dark charcoal backgrounds with vibrant neon purple and pink accents, glowing glassmorphic cards, responsive mobile bottom navigation bar, and Lucide icons.
- 💳 **Direct UPI Payment Flow (Manual Verification)**:
  - Supports Google Pay, PhonePe, Paytm, and BHIM.
  - Displays Jayu's UPI ID (`jayu@upi`) with 1-click copy and dynamic QR code generation.
  - Client uploads payment receipt screenshot and enters the 12-digit UTR transaction reference ID.
  - **Manual Verification by Jayu**: Receipts are never auto-marked as paid. Jayu reviews the receipt in her admin dashboard and approves or rejects it.
- 🔄 **Strict 5-Stage Booking Lifecycle**:
  1. `Pending Payment`
  2. `Payment Verification`
  3. `Confirmed` (Client sees "Payment Received")
  4. `Completed`
  5. `Cancelled`
- 🎥 **Encrypted WebRTC Audio & Video Consultations**:
  - Peer-to-peer WebRTC streaming with STUN fallbacks.
  - Requires mutual consent from both participants before connecting.
  - Live session countdown timer based on booked duration.
  - Camera on/off and microphone mute/unmute toggles.
  - Session auto-terminates when the booked time expires; either party can end early.
- 💬 **Real-Time Communication**:
  - **Public Group Chat**: Real-time Socket.IO community room with online participant counter, photo sharing, and report/block actions.
  - **Private 1-on-1 Chat**: Direct confidential messaging between Jayu and each client with image attachments and read receipts.
- 🛠️ **Zero-Database In-Memory Fallback**: Runs completely out of the box even without a local MongoDB service via an automated in-memory store pre-seeded with test accounts.

---

## 🔑 Accounts

- **Model / Host (Jayu)**: `jayu@gmail.com` (password configured via `HOST_PASSWORD` environment variable on the server).
- **Client**: Register a new account via `/register`.

---

## 📋 Services & Rates Card

| Service | Durations & Pricing |
| :--- | :--- |
| **📞 Voice Call** | 5 Min: ₹200 • 10 Min: ₹400 |
| **💬 Sex Chat** | 5 Min: ₹250 • 10 Min: ₹400 |
| **💯 All Show Available** | Sex Show (5m): ₹300 • Fingering / Boobs Licking / Feets Licking (5m): ₹400 • Mistress (5m): ₹450 • Roleplay (6m): ₹500 • Pussy Licking / Blowjob (5m): ₹600 • CPL (6m): ₹700 • Cum Show (5m): ₹800 |

*Time pass wale direct block. Jayu can edit service names, descriptions, and duration prices directly from her dashboard.*

---

## 🚀 Running the Project

### 1. Install Dependencies
```bash
# In root directory
npm install

# In server directory
cd server && npm install

# In client directory
cd ../client && npm install
```

### 2. Start Backend & Frontend
```bash
# Run both concurrently from the root directory
npm run dev

# Or run separately:
# Backend (Port 5000)
npm run server

# Frontend (Port 5173)
npm run client
```

### 3. Build for Production
```bash
npm run build
```
The server automatically serves the compiled client build from `client/dist` when run in production mode.
