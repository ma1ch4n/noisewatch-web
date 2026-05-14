# NOISEWATCH — User Manual

---

## Table of Contents

1. [Introduction](#introduction)
2. [Getting Started](#getting-started)
   - [Landing Page](#landing-page)
   - [Registration](#registration)
   - [Login](#login)
3. [User Side — Mobile App](#user-side--mobile-app)
   - [Home Screen](#home-screen)
   - [Report Noise](#report-noise)
   - [Noise Map](#noise-map)
   - [Report History](#report-history)
   - [Personal Analytics](#personal-analytics)
   - [Notifications](#notifications)
   - [Noise Health Exposure](#noise-health-exposure)
   - [Community Forum](#community-forum)
   - [User Profile](#user-profile)
4. [Admin Side — Mobile App](#admin-side--mobile-app)
   - [Admin Dashboard](#admin-dashboard-mobile)
   - [Noise Reports (Admin)](#noise-reports-admin-mobile)
   - [Analytics (Admin)](#analytics-admin-mobile)
   - [User Management (Admin)](#user-management-admin-mobile)
   - [Admin Notifications](#admin-notifications)
   - [Export Reports](#export-reports-mobile)
   - [Forum Moderation (Admin)](#forum-moderation-admin-mobile)
   - [Admin Profile](#admin-profile)
5. [Admin Side — Web Dashboard](#admin-side--web-dashboard)
   - [Login (Web)](#login-web)
   - [Admin Dashboard (Web)](#admin-dashboard-web)
   - [Noise Reports (Web)](#noise-reports-web)
   - [Analytics (Web)](#analytics-web)
   - [Heatmap (Web)](#heatmap-web)
   - [User Management (Web)](#user-management-web)
   - [Forum Moderation (Web)](#forum-moderation-web)
   - [Export (Web)](#export-web)
   - [Notifications (Web)](#notifications-web)
   - [Profile (Web)](#profile-web)
6. [Navigation Drawer](#navigation-drawer)
7. [Noise Level Classification](#noise-level-classification)
8. [Report Status Guide](#report-status-guide)

---

## Introduction

NOISEWATCH is an AI-powered noise monitoring and reporting system designed for barangay-level noise disturbance management. It allows community members to record, analyze, and report noise disturbances, while giving barangay officials the tools to monitor, respond to, and resolve complaints efficiently.

The system consists of:
- A **mobile app** for both users and admins
- A **web dashboard** exclusively for admins
- An **AI service** that analyzes audio recordings

---

## Getting Started

### Landing Page

The landing page is the first screen you see when opening the mobile app.

**Steps:**
1. Open the NOISEWATCH mobile app.
2. You will see the animated NOISEWATCH logo with sound wave effects.
3. Three tabs are available at the top:
   - **ABOUT US** — Learn about the development team and the project.
   - **FEATURES** — Browse the four core features: Noise Recording, Noise Reporting, Noise Mapping, and Noise Level Analysis.
   - **HOW TO USE** — A 6-step guide on how to use the app.
4. Scroll through each tab to read the content.
5. At the bottom, tap **Login** to sign in to an existing account, or tap **Register** to create a new one.

---

### Registration

**Available on:** Mobile App

**Steps:**
1. From the Landing Page, tap **Register**.
2. Tap the profile photo circle at the top to upload a profile picture.
   - Select a photo from your gallery (required — you cannot register without one).
   - Crop the image to a square if prompted.
3. Fill in the following fields:
   - **Username** — At least 2 characters.
   - **Email** — Must be a valid email address.
   - **Password** — At least 6 characters.
   - **Confirm Password** — Must match the password above.
4. Tap the eye icon on the password fields to show or hide the text.
5. Tap **Create Account**.
6. If successful, you will receive a verification email. Check your inbox and verify your email before logging in.
7. After verifying, tap **Back to Login** to proceed.

**Common errors:**
- "Photo Required" — You must select a profile photo.
- "Passwords don't match" — Re-enter both password fields.
- "Email already in use" — Use a different email or log in instead.

---

### Login

**Available on:** Mobile App and Web Dashboard

**Steps:**
1. Enter your registered **Email** and **Password**.
2. Tap/click **Sign In**.
3. A loading overlay will appear showing three steps:
   - Verifying credentials
   - Securing your session
   - Loading your profile
4. Once complete, you will be redirected to:
   - **Home Screen** — if you are a regular user.
   - **Admin Dashboard** — if you are an admin.

**Common errors:**
- "Invalid credentials" — Check your email and password.
- "Email not verified" — Check your inbox for the verification email.
- "Too many attempts" — Wait a few minutes before trying again.

> To go back to the Landing Page from Login, tap the back arrow at the top left.

---

## User Side — Mobile App

### Home Screen

The Home Screen is your main hub after logging in as a user.

**What you see:**
- A greeting with your username at the top.
- A hamburger menu (☰) at the top left to open the navigation drawer.
- A bell icon at the top right to view notifications.
- **Stats cards** showing:
  - Total registered users in the system.
  - Total noise reports submitted.
  - Your personal report count.
- **Quick Action buttons:**
  - **Record Noise** — Go to the Report screen.
  - **View Map** — Open the noise heatmap.
  - **My Reports** — View your report history.
  - **Forum** — Open the community forum.
- **Recent Reports** — A list of the latest noise reports from the community, showing location, noise level badge, and time.
- **Noise Hotspots** — Top 5 locations with the most noise activity this week.
- **How It Works** — A quick 3-step guide (Record → Submit → Track).
- A floating **AI Chat** button (robot icon) at the bottom right to open the DecibelAI chatbot.

**Refreshing:**
- Pull down on the screen to refresh all data.

---

### Report Noise

This is the core feature of the app — where you record and submit a noise complaint.

**Steps:**
1. From the Home Screen, tap **Record Noise** or navigate via the drawer.
2. The Report screen opens with two tabs: **Analysis** and **Files**.

**Recording Audio:**
1. Tap the large microphone button to start recording.
   - The button pulses while recording is active.
   - A timer shows the recording duration.
2. Tap the button again to stop recording.
3. The recording is automatically sent to the AI for analysis.

**AI Analysis Results:**
After recording, the AI will display:
- **Noise Type** — e.g., Music, Vehicle, Construction, Party, Animal.
- **Decibel Level** — Measured in dB.
- **Distance Estimate** — How far the noise source is.
- **Noise Level Badge** — Green (Low), Yellow (Medium), Red (High), or Purple (Critical).
- **Reportability** — Whether the noise qualifies as a reportable disturbance.

**Adding Location:**
1. The app will automatically detect your GPS location.
2. If location access is denied, tap **Set Location Manually**.
3. In the manual location modal, you can:
   - Search for an address using the search bar.
   - Tap a point on the map to pin the location.
4. Confirm the location before submitting.

**Adding a Comment:**
- Tap the comment field and type any additional details about the disturbance.

**Submitting the Report:**
1. Review all details (noise type, decibel level, location, comment).
2. Tap **Submit Report**.
3. A confirmation message will appear once the report is successfully submitted.
4. The report is forwarded to the barangay admin for review.

---

### Noise Map

The Noise Map shows all submitted noise reports plotted on an interactive map.

**Steps:**
1. Open the drawer and tap **Map**, or tap **View Map** from the Home Screen.
2. The map loads centered on your current GPS location.
   - If location permission is denied, it defaults to Manila, Philippines.

**Reading the Map:**
- Each **colored circle/marker** represents a noise report.
  - Green = Low noise level
  - Yellow = Medium
  - Red = High
  - Purple = Critical
- Tap a marker to see a **callout popup** with:
  - Noise type and level
  - Address/location
  - Date and time of the report

**Controls:**
- Tap the **recenter button** (crosshair icon) to return the map to your current location.
- Open the drawer using the hamburger menu (☰) at the top left.

**Auto-refresh:**
- Map data refreshes automatically every 30 seconds.

---

### Report History

View all noise reports you have personally submitted.

**Steps:**
1. Open the drawer and tap **My Reports**, or tap **My Reports** from the Home Screen.
2. A list of your submitted reports appears, sorted by most recent.
3. Each report card shows:
   - Noise type and level badge
   - Location
   - Date and time submitted
   - Current status (Pending, Monitoring, Action Required, Resolved)
4. Tap a report to view its full details, including the AI analysis results.

**Refreshing:**
- Pull down to refresh the list.

---

### Personal Analytics

View statistics and trends based on your own submitted reports.

**Steps:**
1. Open the drawer and tap **My Analytics**.
2. The screen shows:
   - Total reports submitted
   - Reports by noise level (Green/Yellow/Red/Critical)
   - Resolution rate (percentage of your reports that were resolved)
   - Most common noise types you've reported
   - A timeline of your reporting activity

**Period Filter:**
- Tap **Daily**, **Weekly**, **Monthly**, or **Yearly** to change the time range.

---

### Notifications

Stay updated on the status of your submitted reports.

**Steps:**
1. Tap the bell icon on the Home Screen, or open the drawer and tap **Notifications**.
2. A list of notifications appears, each showing:
   - The report it relates to
   - The new status (e.g., "Your report is now being monitored")
   - A colored badge indicating the status
   - Time since the update
3. Unread notifications are highlighted.
4. Tap **Mark All as Read** to clear the unread count.

**Status badges:**
- Gray clock = Pending Review
- Yellow eye = Being Monitored
- Red alert = Action Required
- Green checkmark = Resolved

**Auto-refresh:**
- Notifications poll every 30 seconds while the app is open.

---

### Noise Health Exposure

Learn about the health effects of noise pollution.

**Steps:**
1. Open the drawer and tap **Health Exposure**.
2. The screen provides educational content on:
   - How different decibel levels affect health
   - Safe exposure limits
   - Tips for protecting yourself from noise pollution

---

### Community Forum

A shared discussion board where users can post about noise-related topics.

**Steps:**

**Viewing Posts:**
1. Open the drawer and tap **Community Forum**.
2. A feed of posts appears, showing:
   - Author name and profile photo
   - Post text and/or attached image/video
   - Time posted
   - Like count and comment count

**Creating a Post:**
1. Tap the **+ New Post** button (or compose icon).
2. A modal opens. Type your message in the text field.
3. Optionally attach an image or video by tapping the image/video icon.
4. Tap **Post** to submit.
   - Posts with inappropriate language will be rejected automatically.

**Liking a Post:**
- Tap the heart/like icon on any post to like it. Tap again to unlike.

**Commenting:**
- Tap the comment icon on a post to view and add comments.
- Type your comment and tap **Send**.

**Refreshing:**
- Pull down to refresh the feed.

---

### User Profile

Manage your account settings.

**Steps:**
1. Open the drawer and tap **Profile**.
2. Your profile page shows:
   - Profile photo
   - Username
   - Email address
   - Account type (User)
3. You can update your:
   - Profile photo (tap the photo to change it)
   - Username
   - Password
4. Tap **Save** to apply changes.
5. Tap **Logout** to sign out of your account.

---

## Admin Side — Mobile App

Admin users access a separate set of screens after logging in. The navigation drawer shows admin-specific options.

---

### Admin Dashboard (Mobile)

The main overview screen for admins.

**What you see:**
- A greeting with the admin's name.
- A bell icon for notifications (shows unread count badge).
- **Period selector** — Switch between Daily, Weekly, Monthly, Yearly.
- **Stats cards:**
  - Total Users
  - Total Reports
  - Pending Reports
  - Resolved Reports
  - Resolution Rate (%)
- **Noise Level Breakdown** — Count of reports per level (Green/Yellow/Red/Critical).
- **Recent Activity** — Latest report submissions with noise type, level, location, and time.
- **Top Noise Locations** — Top 5 hotspot areas ranked by report count.
- **Notification bell modal** — Tap the bell to see a quick list of recent alerts (reports from the last 2 hours).

**Refreshing:**
- Pull down to refresh. Data also auto-refreshes every 30 seconds.

---

### Noise Reports (Admin Mobile)

Review and manage all submitted noise reports.

**Steps:**
1. Open the drawer and tap **Noise Reports**.
2. A list of all reports appears with filters at the top:
   - **All**, **Pending**, **Monitoring**, **Action Required**, **Resolved**
3. Tap a filter tab to narrow the list.
4. Each report card shows:
   - Noise type and level badge
   - Location and timestamp
   - Current status
   - Reporter's name
5. Tap a report to open its full detail view:
   - AI analysis results (noise type, decibel, distance)
   - Location on a mini-map
   - Audio/video playback (tap the play button)
   - Admin comment field
6. To update the status:
   - Tap the **Update Status** button.
   - Choose from: Pending → Monitoring → Action Required → Resolved.
   - Add an optional admin comment.
   - Tap **Confirm**.
7. The reporter will receive a notification about the status change.

**Search:**
- Use the search bar at the top to find reports by location or noise type.

---

### Analytics (Admin Mobile)

Detailed analytics and reporting tools for admins.

**Steps:**
1. Open the drawer and tap **Analytics**.
2. Select a time period: **Daily**, **Weekly**, **Monthly**, or **Yearly**.
3. The screen displays:
   - Total reports for the period
   - Noise level distribution (Green/Yellow/Red/Critical counts)
   - Top noise categories
   - Top 5 noise hotspot locations
   - **AI Summary** — An AI-generated text summary of noise trends and insights for the selected period.

**Exporting a PDF Report:**
1. Tap the **Export PDF** button.
2. A PDF report is generated with all analytics data.
3. The share sheet opens — save the file or share it via email/messaging apps.

**Emailing a Report:**
1. Tap the **Email Report** button.
2. A modal appears — enter the recipient's email address.
3. Tap **Send**.
4. The analytics report is sent to the specified email.

**Refreshing:**
- Pull down to refresh analytics data.

---

### User Management (Admin Mobile)

View and manage registered user accounts.

**Steps:**
1. Open the drawer and tap **User Management**.
2. A list of all registered users appears, showing:
   - Profile photo
   - Username and email
   - Account type (User/Admin)
   - Registration date
3. Tap a user to view their profile details and report history.
4. Admin actions available per user:
   - **Suspend/Activate** account
   - **Delete** account (with confirmation prompt)

---

### Admin Notifications

View system-wide alerts and activity notifications.

**Steps:**
1. Open the drawer and tap **Notifications**, or tap the bell icon on the dashboard.
2. Notifications include:
   - New report submissions
   - Reports flagged as high or critical severity
   - System alerts
3. Tap a notification to navigate to the related report.
4. Tap **Mark All as Read** to clear the unread badge.

---

### Export Reports (Mobile)

Export noise report data for record-keeping or sharing.

**Steps:**
1. Open the drawer and tap **Export Reports**.
2. Select the desired date range or period.
3. Choose the export format (PDF).
4. Tap **Export**.
5. The file is generated and the share sheet opens — save or share as needed.

---

### Forum Moderation (Admin Mobile)

Review and moderate community forum posts.

**Steps:**
1. Open the drawer and tap **Forum Moderation**.
2. A list of all forum posts appears.
3. Each post shows the author, content, media (if any), and post time.
4. To remove a post:
   - Tap the **Delete** button on the post.
   - Confirm the deletion in the prompt.
5. Posts with flagged content are highlighted for easier review.

---

### Admin Profile

Manage the admin account settings.

**Steps:**
1. Open the drawer and tap **Profile**.
2. View and update:
   - Profile photo
   - Username
   - Email
   - Password
3. Tap **Save** to apply changes.
4. Tap **Logout** to sign out.

---

## Admin Side — Web Dashboard

The web dashboard is accessible via browser and is exclusively for admin accounts.

**URL:** Navigate to the deployed web app URL and go to `/login`.

---

### Login (Web)

**Steps:**
1. Open the web dashboard URL in your browser.
2. Enter your admin **Email** and **Password**.
3. Click **Sign In**.
4. You will be redirected to the Admin Dashboard.

> Non-admin accounts cannot access the web dashboard. Only accounts with `userType: admin` are allowed.

---

### Admin Dashboard (Web)

The main overview page at `/dashboard`.

**What you see:**
- A sidebar navigation on the left with links to all admin pages.
- **KPI cards** at the top:
  - Total Users
  - Total Reports
  - Pending Reports
  - Resolved Reports
  - Resolution Rate
- **Period selector** — Daily, Weekly, Monthly, Yearly tabs.
- **Recent Activity feed** — Latest report submissions with noise type, level, location, and time.
- **Top Noise Locations** — Ranked list of the most active noise hotspots.
- **Noise Level Breakdown** — Visual breakdown of reports by severity.
- **Notification bell** — Click to see recent alerts in a dropdown.

**Refreshing:**
- The dashboard auto-refreshes every 30 seconds. You can also reload the page manually.

---

### Noise Reports (Web)

Located at `/admin/reports`.

**Steps:**
1. Click **Noise Reports** in the sidebar.
2. A table of all submitted reports loads with columns:
   - Reporter name, noise type, level, location, date, status.
3. Use the **filter tabs** at the top to filter by status: All, Pending, Monitoring, Action Required, Resolved.
4. Use the **search bar** to search by location, noise type, or reporter name.
5. Click a report row to open the detail panel:
   - Full AI analysis (noise type, decibel, distance, classification)
   - Location details
   - Audio/video playback
   - Reporter information
6. To update the status:
   - Select a new status from the dropdown.
   - Add an optional admin note.
   - Click **Update**.
7. The reporter receives a push notification about the update.

---

### Analytics (Web)

Located at `/admin/analytics`.

**Steps:**
1. Click **Analytics** in the sidebar.
2. Select a time period using the tabs: Daily, Weekly, Monthly, Yearly.
3. The page displays:
   - Summary stats (total reports, resolution rate, average decibel)
   - **Noise Level Chart** — Bar or pie chart of reports by severity level.
   - **Noise Category Breakdown** — Most common noise types.
   - **Trend Line** — Report volume over time.
   - **Top Locations** — Ranked hotspot list.
   - **AI Insights** — AI-generated summary of patterns and recommendations.
4. Click **Export PDF** to download a formatted analytics report.
5. Click **Email Report** to send the report to a specified email address.

---

### Heatmap (Web)

Located at `/admin/heatmap`.

**Steps:**
1. Click **Heatmap** in the sidebar.
2. An interactive map loads showing noise intensity across the area.
   - Hotter colors (red/orange) = higher noise concentration.
   - Cooler colors (green/blue) = lower noise activity.
3. Use the period filter to change the time range displayed.
4. Hover over or click a hotspot to see the number of reports and dominant noise type.
5. Use the zoom controls to explore specific neighborhoods.

---

### User Management (Web)

Located at `/admin/users`.

**Steps:**
1. Click **User Management** in the sidebar.
2. A table of all registered users loads with columns:
   - Profile photo, username, email, account type, registration date, status.
3. Use the **search bar** to find a specific user.
4. Click a user row to view their full profile and report history.
5. Available actions:
   - **Suspend** — Temporarily disable the account.
   - **Activate** — Re-enable a suspended account.
   - **Delete** — Permanently remove the account (requires confirmation).

---

### Forum Moderation (Web)

Located at `/admin/forum`.

**Steps:**
1. Click **Forum Moderation** in the sidebar.
2. All community forum posts are listed, showing:
   - Author, post content, attached media, date, like/comment counts.
3. To delete a post:
   - Click the **Delete** button next to the post.
   - Confirm in the dialog.
4. Flagged posts (those containing potentially inappropriate content) are highlighted.
5. Use the search/filter tools to find specific posts by author or keyword.

---

### Export (Web)

Located at `/admin/export`.

**Steps:**
1. Click **Export** in the sidebar.
2. Select the date range for the export.
3. Choose the data type (all reports, filtered reports, analytics summary).
4. Click **Export PDF** or **Export CSV** depending on the available options.
5. The file downloads to your browser's default download folder.

---

### Notifications (Web)

Located at `/admin/notification`.

**Steps:**
1. Click **Notifications** in the sidebar, or click the bell icon in the top bar.
2. A list of all system notifications appears:
   - New report submissions
   - High/critical severity alerts
   - Status update confirmations
3. Click a notification to navigate to the related report.
4. Click **Mark All as Read** to clear unread indicators.

---

### Profile (Web)

Located at `/admin/profile`.

**Steps:**
1. Click **Profile** in the sidebar.
2. View your current admin account details.
3. Update:
   - Profile photo
   - Username
   - Email
   - Password (enter current password to confirm)
4. Click **Save Changes**.
5. Click **Logout** to end your session and return to the login page.

---

## Navigation Drawer

The navigation drawer is accessible from any screen by tapping the hamburger menu (☰) at the top left.

**User Drawer options:**
- Home
- Record Noise (Report)
- Map
- My Reports (Report History)
- My Analytics
- Notifications
- Health Exposure
- Community Forum
- Profile
- Logout

**Admin Drawer options:**
- Dashboard
- Noise Reports
- Analytics
- User Management
- Notifications
- Export Reports
- Forum Moderation
- Profile
- Logout

**To close the drawer:**
- Tap anywhere outside the drawer, or swipe it back to the left.

---

## Noise Level Classification

NOISEWATCH uses a 4-tier color-coded system to classify noise severity:

| Level    | Color  | Description                                      |
|----------|--------|--------------------------------------------------|
| Low      | Green  | Minimal disturbance, within acceptable limits    |
| Medium   | Yellow | Noticeable noise, may cause mild disruption      |
| High     | Red    | Significant disturbance, likely violates limits  |
| Critical | Purple | Extreme noise, immediate action recommended      |

---

## Report Status Guide

Each submitted report goes through the following status lifecycle:

| Status          | Color  | Meaning                                              |
|-----------------|--------|------------------------------------------------------|
| Pending Review  | Gray   | Report received, awaiting admin review               |
| Being Monitored | Yellow | Admin is actively monitoring the situation           |
| Action Required | Red    | Barangay action has been initiated                   |
| Resolved        | Green  | The noise disturbance has been addressed and closed  |

Users receive a push notification each time their report's status is updated.

---

*NOISEWATCH — Developed by BSIT 4th Year students under the guidance of Dr. Rico S. Santos.*
