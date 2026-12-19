# Blueflow AI 🌊

**Blueflow AI** is an AI-powered workplace productivity application designed to help professionals automate everyday tasks, improve efficiency, and manage their workloads. It combines intelligent email generation, meeting summarisation, and task planning in one modern, user-friendly dashboard.

## 📌 Project Overview

Blueflow AI aims to simplify workplace productivity by providing AI-powered tools that help users:

- Generate professional emails tailored to different audiences and communication styles.
- Summarise lengthy meeting notes and extract important information.
- Organise daily and weekly schedules through intelligent task planning.

The application features a modern SaaS-style interface with an ocean-inspired colour palette, responsive layouts, and intuitive navigation.

## ✨ Features Implemented

### 1. Smart Email Generator
- Generate professional emails based on user instructions.
- Select different communication tones:
  - Formal
  - Friendly
  - Persuasive
- Customise emails according to the intended audience:
  - Client
  - Manager
  - Team
- Edit, copy, and regenerate email outputs.

### 2. Meeting Notes Summarizer
- Convert lengthy meeting notes into concise summaries.
- Extract key decisions and important discussion points.
- Identify action items and assigned responsibilities.
- Highlight important deadlines and due dates.
- Edit generated summaries and action items.

### 3. AI Task Planner
- Generate daily and weekly schedules.
- Organise tasks according to priority and deadlines.
- Suggest time-management and workload optimisation strategies.
- Present schedules in an organised and easy-to-follow format.

### 4. Dashboard and User Interface
- Modern SaaS-inspired dashboard.
- Sidebar navigation for easy access to application features.
- Responsive design for desktop, tablet, and mobile devices.
- Ocean-inspired colour scheme featuring different shades of blue and turquoise.
- Editable AI outputs.
- Responsible AI disclaimer.

## 🛠️ Technologies and Tools Used

| Technology | Purpose |
|---|---|
| React | Frontend development |
| TypeScript | Application logic and type safety |
| Tailwind CSS | Styling and responsive layouts |
| Lucide Icons | User interface icons |
| Lovable | AI-assisted application development |
| Git | Version control |
| GitHub | Source code hosting |

**AI Integration:** A supported AI model/API, such as Google Gemini, can be integrated to provide genuine AI-generated responses. Actual AI functionality depends on configuring the relevant integration.

## ⚙️ Setup Instructions

### Prerequisites

Ensure that the following tools are installed:

- [Node.js](https://nodejs.org/)
- npm (included with Node.js)
- [Git](https://git-scm.com/)
- A code editor such as [Visual Studio Code](https://code.visualstudio.com/)

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
```

Navigate into the project directory:

```bash
cd YOUR-REPOSITORY
```

### 2. Install Dependencies

Run the following command to install the required dependencies:

```bash
npm install
```

### 3. Configure Environment Variables

If an AI provider has been integrated, configure the required API credentials using the environment-variable names specified by the project.

**Important:** Never expose private API keys in frontend code or commit credentials to GitHub. Use secure secret management or a server-side integration where required.

### 4. Run the Application

Start the local development server:

```bash
npm run dev
```

Open the local URL displayed in the terminal in your preferred web browser.

### 5. Build for Production

To create a production build, run:

```bash
npm run build
```

## 🤖 AI Functionality

Blueflow AI is designed to use structured AI prompts to generate contextual and relevant responses based on user input.

The application distinguishes between genuine AI-generated responses and demonstration outputs.

If an AI provider has not been configured, the application may operate in Demo Mode, where responses are generated using predefined rules rather than an actual AI model.

## 🔒 Responsible AI Disclaimer

AI-generated content may contain inaccuracies or omit important information. Users should review and verify all generated emails, meeting summaries, action items, deadlines, and schedules before relying on them.

Avoid submitting confidential or sensitive workplace information unless the configured AI service is approved for handling such data.

## 🚀 Future Improvements

Potential future enhancements include:

- User authentication and personalised accounts.
- Integration with Google Calendar and Gmail.
- Saving and managing previous AI-generated outputs.
- Advanced task scheduling and calendar synchronisation.
- Additional AI models and custom prompt configurations.

## 📄 License

No license has currently been specified for this project. A suitable open-source license can be added in the future.

---

**Blueflow AI – Let productivity flow. 🌊**
