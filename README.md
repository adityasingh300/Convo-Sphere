# 💬 ConvoSphere — Real-Time Messaging Android App & Live Web Workspace

<p align="center">
  <img src="https://img.shields.io/badge/Android-Java_17_%7C_Material_3-3DDC84?style=for-the-badge&logo=android&logoColor=white"/>
  <img src="https://img.shields.io/badge/Firebase-Auth_%2B_RTDB_%2B_FCM-FFCA28?style=for-the-badge&logo=firebase&logoColor=black"/>
  <img src="https://img.shields.io/badge/Web_Workspace-Node.js_%2B_SSE-339933?style=for-the-badge&logo=node.js&logoColor=white"/>
  <img src="https://img.shields.io/badge/Node_Test-passing-6E9F18?style=for-the-badge&logo=node.js&logoColor=white"/>
  <img src="https://img.shields.io/badge/License-MIT-brightgreen?style=for-the-badge"/>
</p>

<p align="center">
  <strong>ConvoSphere</strong> is a complete cross-platform real-time messaging suite featuring both a polished <strong>Android App</strong> (Java + Material 3 + Firebase Auth/RTDB/FCM) and an instantly runnable <strong>Real-Time Web Workspace</strong> powered by zero-dependency Node.js + Server-Sent Events (SSE) with ConvoBot AI.
</p>

---

## 📸 Android Mobile Screens

<p align="center">
  <img src="screenshots/registrationviewinphone.png" width="30%" alt="Registration Screen"/>
  <img src="screenshots/loginviewinphone.png" width="30%" alt="Login Screen"/>
</p>

---

## ✨ Features (Web Workspace + Android App)

| Feature | Web Workspace (`npm start`) | Android App (`app/`) |
|---|---|---|
| 🔐 **Authentication** | Scrypt-hashed accounts, 1-click Demo Login, Password Reset | Firebase Email/Password Auth, Splash auto-login, Password Reset |
| 💬 **Real-Time Messaging** | Server-Sent Events (SSE) live push across rooms & DMs | Firebase Realtime Database live listeners |
| ⌨️ **Typing & Presence** | Real-time typing indicator + glowing Online/Offline dots | `onDisconnect()` presence + live peer typing status |
| 😀 **Reactions & Replies** | Emoji picker, message quote-replies, hover reactions (`👍 ❤️ 🔥 🚀`), delete | Material 3 chat bubbles with timestamps & long-press real message deletion |
| 🤖 **ConvoBot AI** | Built-in `@ai` assistant for chat recaps, reply drafts & Q&A | Extensible Firebase Messaging & room architecture |
| 🔍 **Search & Export** | Contact filter, in-chat message search, 1-click `.txt` transcript export | Live `SearchView` contact filtering in `MainActivity` |
| 🌗 **Modern Theme & Profile** | Dark / Light theme toggle, profile name/status/avatar color picker | Material 3 theme (`colors.xml`), safe profile & image updates in `SettingActivity` |
| 🔔 **Push Notifications** | Live stream instant alerts | Activated `MyFirebaseMessagingService` with Android 13+ channels |

---

## 🏗️ Architecture

```mermaid
flowchart LR
    WEB["Web UI (Dark/Light SPA + SSE)"] --> NODE["server.js (Auth + Channels + ConvoBot AI + SSE)"]
    NODE --> STORE["data/convosphere.json"]
    AND["Android App (Material 3 Java)"] --> FB["Firebase Auth + RTDB + Storage + FCM"]
```

```text
Convo-Sphere/
├── web/                              # Instantly runnable Dark/Light Real-Time Web App
│   ├── index.html
│   ├── css/convosphere.css
│   └── js/app.js
├── server.js                         # Zero-dependency Node HTTP + SSE server & ConvoBot AI
├── tests/convosphere.test.js         # End-to-end automated Node test suite
├── app/                              # Android Studio Gradle Application Module
│   ├── build.gradle
│   └── src/
│       ├── main/
│       │   ├── AndroidManifest.xml
│       │   ├── java/com/example/letss_talk/
│       │   │   ├── MainActivity.java
│       │   │   ├── chatwindo.java
│       │   │   ├── messagesAdpter.java
│       │   │   ├── UserAdpter.java
│       │   │   ├── SettingActivity.java
│       │   │   ├── Registration.java
│       │   │   ├── login.java
│       │   │   ├── ResetPassword.java
│       │   │   ├── splash.java
│       │   │   ├── MyFirebaseMessagingService.java
│       │   │   ├── Users.java
│       │   │   └── msgModelclass.java
│       │   └── res/
│       │       ├── layout/           # Modernized Material 3 XML layouts
│       │       ├── drawable/         # Chat bubble shapes & online indicator
│       │       └── values/           # colors.xml, strings.xml, themes.xml
│       └── test/java/...             # JUnit tests
├── build.gradle & settings.gradle
├── package.json
└── LICENSE                           # MIT License
```

---

## 🚀 Getting Started

### Option 1 — Run the Real-Time Web Workspace Instantly (`npm start`)

Zero installations required beyond Node.js ≥ 18:

```bash
git clone https://github.com/adityasingh300/Convo-Sphere.git
cd Convo-Sphere
npm start
```

Open **[http://localhost:3000](http://localhost:3000)** and click **⚡ 1-Click Demo Workspace** (or register a new account)!

Run automated end-to-end tests:

```bash
npm test
```

### Option 2 — Build & Run the Android App in Android Studio

1. Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com/) and enable **Authentication (Email/Password)**, **Realtime Database**, **Storage**, and **Cloud Messaging**.
2. Register Android app package `com.example.letss_talk` and download `google-services.json` into `app/google-services.json`.
3. Open this repository in **Android Studio**, let Gradle sync, and click **Run ▶**.

---

## 🔧 Key Upgrades (v2.0.0)

- **Organized Proper Android Gradle Structure:** Migrated loose root `.java`/`.xml` files into `app/src/main/...` with `build.gradle`, `settings.gradle`, `AndroidManifest.xml`, Material 3 `values/`, and bubble/dot `drawable/` resources.
- **Security & Crash Fixes:** Removed plaintext `password` storage from `Users.java` & RTDB writes; fixed `SettingActivity` erasing existing profile image URLs on partial updates; fixed `NullPointerException` guards in `chatwindo` & `UserAdpter`; fixed `login.java` password validation message & `ProgressDialog` lifecycle.
- **New Android Features:** Enabled & fixed `MyFirebaseMessagingService` notifications, added real Firebase `onDisconnect()` online indicators, real-time typing indicator, contact search filtering, formatted `HH:mm` message timestamps, and real message deletion.
- **Added Complete Live Web Workspace (`server.js` + `web/`):** Built a full real-time Dark/Light SSE chat workspace with ConvoBot AI (`@ai`), reactions, quote-replies, channel creation, transcript export, and end-to-end Node tests.

---

## 🗂️ My Other Projects

| Project | Description |
|---|---|
| [FAMMED Digital Studio](https://github.com/adityasingh300/FAMMED-PROJECT) | Modern Dark/Light creative studio platform + scope estimator |
| [Resume Screening RAG Pipeline](https://github.com/adityasingh300/Resume-Screening-RAG-Pipeline) | Dual-mode RAG Fusion + RRF resume screening & matchmaking app |
| [Multi-Agent Financial RAG](https://github.com/adityasingh300/financial-rag-system) | Multi-agent RAG pipeline for financial filings with SQLite telemetry |
| [JobPilotAI](https://github.com/adityasingh300/JobPilotAI) | Enterprise Java 21 + JavaFX job application tracker & AI copilot |
| [LinkPilot Flutter](https://github.com/adityasingh300/LinkPilot-Flutter) | Flutter + Isar DB link collector & PDF report scheduler |
| [AI YouTube Assistant](https://github.com/adityasingh300/AI-YouTube-Assistant) | Chat with any YouTube video using hybrid RAG |
| [AI Research Assistant](https://github.com/adityasingh300/AI-Research-Assistant) | Multi-document RAG research tool |
| [DocChatAI](https://github.com/adityasingh300/DocChatAI) | Chat with PDFs, Word docs, and Markdown files |
| [ElectroRec AI](https://github.com/adityasingh300/Ecommerce-Recommender) | AI product recommendations for e-commerce |
| [ShopSense AI](https://github.com/adityasingh300/Ecommerce-product-recommendation-system) | Personalised shopping recommendation engine |
| [Chatter](https://github.com/adityasingh300/chatter) | Real-time full-stack chat application |
| [Airline Booking System](https://github.com/adityasingh300/Airline_Booking_Reservation_System) | Microservices airline reservation backend |
| [Startup Software](https://github.com/adityasingh300/Startup-Software) | Next.js 13 & Tailwind CSS startup/SaaS template |

---

## 👨‍💻 Author

<table>
  <tr>
    <td align="center" width="140">
      <strong>Aditya Kumar</strong><br/>
      <sub>Full-Stack &amp; AI/ML Engineer</sub>
    </td>
    <td>
      <ul>
        <li>🎓 B.Tech Computer Science</li>
        <li>🤖 Passionate about AI, ML, Real-Time Messaging, Android, and Scalable Web Systems</li>
        <li>🛠️ Experienced with Java, Android/Flutter, JavaScript/TypeScript, Python, React, FastAPI, Firebase</li>
        <li>☁️ Cloud-native enthusiast — Docker, Kubernetes, GCP</li>
      </ul>
      <p>
        <a href="https://www.linkedin.com/in/aditya-kumar6/">
          <img src="https://img.shields.io/badge/LinkedIn-aditya--kumar6-0A66C2?style=flat-square&logo=linkedin&logoColor=white"/>
        </a>
        &nbsp;
        <a href="https://github.com/adityasingh300">
          <img src="https://img.shields.io/badge/GitHub-adityasingh300-181717?style=flat-square&logo=github&logoColor=white"/>
        </a>
      </p>
    </td>
  </tr>
</table>

---

## 📄 License

```text
MIT License

Copyright (c) 2026 Aditya Kumar

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

<p align="center">Made with ❤️ in India &nbsp;|&nbsp; <a href="https://www.linkedin.com/in/aditya-kumar6/">Connect on LinkedIn</a></p>
