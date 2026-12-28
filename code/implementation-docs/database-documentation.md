# Database documentation

MongoDB is the persistent database. Mongoose models are:

- `User`: accounts, role, department mapping and active status
- `Department`: municipal department records
- `Complaint`: complaint content, evidence, ownership, assignment, status and deadline
- `StatusHistory`: previous/new status, actor and remarks
- `Notification`: recipient, complaint, event type and read state
- `Feedback`: unique citizen rating and comments per complaint

Passwords are stored only as bcrypt hashes. Complaint IDs, status/category and department indexes support filtering and tracking.
