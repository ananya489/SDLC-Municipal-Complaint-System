# Requirement-to-implementation mapping

| SRS area | Database model | Backend module | Frontend module |
|---|---|---|---|
| User registration and authentication | `User` | `authController`, `auth.js` | Login, Register |
| Profile and account management | `User` | `authRoutes`, `adminController` | Dashboard, Admin Users |
| Complaint submission and evidence | `Complaint` | `complaintController`, `upload.js` | ComplaintForm |
| Complaint ownership and tracking | `Complaint`, `StatusHistory` | `listComplaints`, `getComplaint` | Complaints, ComplaintDetail |
| Verification and rejection | `Complaint`, `StatusHistory`, `Notification` | `verifyComplaint`, `statusService` | ComplaintDetail |
| Department and worker assignment | `Department`, `User`, `Complaint` | `assignComplaint` | ComplaintDetail |
| Field-worker progress and evidence | `Complaint` | `updateProgress`, `upload.js` | ComplaintDetail |
| Resolution approval | `Complaint`, `StatusHistory` | `reviewResolution` | ComplaintDetail |
| Feedback and reopening | `Feedback`, `Complaint` | `submitFeedback`, `reopenComplaint` | ComplaintDetail |
| Notifications | `Notification` | `notificationController` | Notifications |
| Dashboards and reports | All models | `dashboardController`, `reportController` | Dashboard, Admin pages |
| AI advisory suggestions | Not persisted | `aiService` | Submission response |

The SRS status name `Under Review` is used consistently. `Under Verification` in the master prompt is treated as an implementation description conflict and normalized to `Under Review`, which is the SRS value.
