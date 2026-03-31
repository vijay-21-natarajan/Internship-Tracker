# Internship Portal — Frontend Integration Specification

## Context for the LLM

You are modifying an **existing React frontend** to connect it to a **fully built Express.js backend**. The frontend currently has complete UI/UX (Tailwind CSS, nice animations, components) but uses **only hardcoded mock data** — no real API calls exist yet. Your job is to wire each page to its corresponding backend APIs without breaking the existing UI design and structure.

**Do not redesign the UI. Preserve all existing JSX structure, class names, and component hierarchy. Only add state management, API calls, and replace hardcoded mock data with real data.**

---

## Project Structure

```
/
├── server/           ← Express.js backend (already running on :5001)
└── client/           ← React + Vite frontend (your target)
    └── src/
        ├── App.jsx         ← Router setup — DO NOT change route paths
        ├── main.jsx
        ├── App.css
        └── Pages/
            ├── Login.jsx
            ├── Student/
            │   ├── StudentProfile.jsx   → /profile-student
            │   ├── MyInternship.jsx     → /internship-student
            │   ├── Bonafide.jsx         → /bonafide-student
            │   └── StudentNavbar.jsx    (do not modify)
            ├── Faculty/
            │   ├── FacultyHome.jsx      → /home-faculty
            │   ├── OdRequests.jsx       → /od-faculty
            │   ├── BonafideRequests.jsx → /bonafide-faculty
            │   ├── DocumentVerification.jsx → /document-faculty
            │   ├── FacultyInsights.jsx  → /insights-faculty
            │   ├── FacultyProfile.jsx   → /profile-faculty
            │   └── FacultyNavbar.jsx    (do not modify)
            └── Admin/
                └── (skip — no backend implemented for admin)
```

---

## Tech Stack

- React 19, Vite
- React Router DOM v7
- Tailwind CSS v4 (already configured)
- Lucide React (icons)
- **No axios** — use native `fetch` API

---

## Step 1: Create Shared Utilities First

Create these two new files before touching any pages. All pages will import from them.

### `client/src/lib/api.js`

```javascript
const BASE_URL = 'http://localhost:5001';

export async function apiFetch(path, options = {}) {
  const token = localStorage.getItem('access_token');
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'API request failed');
  }
  return data;
}
```

### `client/src/lib/supabase.js`

```javascript
import { createClient } from '@supabase/supabase-js';
// Run first: npm install @supabase/supabase-js  (inside client/ directory)
const SUPABASE_URL = 'https://zhjthfqhwdxxvwzulkgj.supabase.co';
const SUPABASE_ANON_KEY = 'ASK_PROJECT_OWNER_FOR_ANON_KEY'; 
// ⚠️ Use the ANON key (not the service role key).
// Find it in: Supabase Dashboard → Project Settings → API → "anon public" key
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
```

---

## Step 2: Authentication & Session

### Rules
- After login: Save `access_token` and `user` object in `localStorage`.
- On logout: Clear both keys, redirect to `/login`.
- `user` object shape: `{ id, email, role }` where role is `"STUDENT"` or `"INCHARGE"`.
- Every protected API call must include `Authorization: Bearer <access_token>` header — the `apiFetch` helper above handles this automatically.

### Add Auth Guard to `App.jsx`

Add a `ProtectedRoute` component and wrap all non-login routes. Here is the pattern to add to `App.jsx`:

```jsx
// Add this component inside App.jsx BEFORE AppContent:
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('access_token');
  if (!token) return <Navigate to="/login" replace />;
  return children;
};

// Then wrap every route EXCEPT /login like this:
<Route path='/internship-student' element={<ProtectedRoute><MyInternship /></ProtectedRoute>} />
// ... repeat for all other protected routes
```

---

## Step 3: Page-by-Page Integration

### 3.1 `Login.jsx` (currently: hardcoded role redirect, no real API)

**Current state**: Has beautiful UI with role selector (student/faculty/admin) and login form, but `handleLogin` just navigates without calling the API.

**Integration requirements**:
1. Add `email` and `password` state for the two inputs — connect them with `value` and `onChange`.
2. Replace `handleLogin` to call `POST /api/auth/login`:
   ```javascript
   const handleLogin = async (e) => {
     e.preventDefault();
     setError('');
     setLoading(true);
     try {
       const res = await fetch('http://localhost:5001/api/auth/login', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({ email, password })
       });
       const data = await res.json();
       if (!data.success) throw new Error(data.error);
       localStorage.setItem('access_token', data.data.session.access_token);
       localStorage.setItem('user', JSON.stringify(data.data.user));
       // Redirect based on role
       if (data.data.user.role === 'STUDENT') navigate('/internship-student');
       else if (data.data.user.role === 'INCHARGE') navigate('/home-faculty');
       else navigate('/home-admin');
     } catch (err) {
       setError(err.message);
     } finally {
       setLoading(false);
     }
   };
   ```
3. Add an error message `<p>` element below the form to show `error` state (red text).
4. Disable the submit button and show a loading indicator when `loading` is true.
5. The role selector (student/faculty/admin tiles) can remain as visual UI only — the actual role comes from the API response, not the selector.

**API**: `POST /api/auth/login` → `{ email, password }` → `{ success, data: { session: { access_token }, user: { id, email, role } } }`

---

### 3.2 `StudentProfile.jsx` (currently: hardcoded student object, display-only)

**Current state**: Shows a profile card with hardcoded `student` object. Has a password change modal (keep as-is). Profile details are display-only with no edit form.

**Integration requirements**:
1. On mount: call `GET /api/students/profile` to load real data. If 404, profile does not exist yet — proceed with empty state.
2. Replace the hardcoded `student` object with state loaded from API.
3. Make the profile fields editable — show an edit form (can be a modal similar to the existing password modal, or replace InfoItem with inputs on an "Edit" button click).
4. On save: call `POST /api/students/profile` with all fields.
5. Map API fields: `full_name → name`, `dept → class`, `year → year`, `reg_no → rollNo`, and get `email` from `localStorage.getItem('user')`.

**Edit Form Fields** (open in a modal or inline):
| API field | Label shown | Input type |
|---|---|---|
| reg_no | Student ID / Reg No | text |
| full_name | Full Name | text |
| dept | Department | text |
| year | Academic Year | number (1–5) |
| gender | Gender | select: Male/Female/Other |
| phone | Phone | text |
| linkedin_url | LinkedIn Profile URL | url |

**APIs**:
- `GET /api/students/profile` → `{ success, data: { user_id, reg_no, full_name, dept, year, gender, phone, linkedin_url } }`
- `POST /api/students/profile` (body: same fields) → `{ success, data: {...} }`

---

### 3.3 `MyInternship.jsx` (currently: partially integrated with backend + local-only workspace/survey state)

**Current state**: The page already fetches internships and creates new internship records. However, workspace document uploads and exit survey completion are still local-only in the frontend unless explicitly synced to backend using the new PATCH endpoints below.

**Integration requirements**:
1. On mount: call `GET /api/internships/my` and populate the `internships` state.
2. Internship creation form must send this backend schema:
   - Required: `company_name`, `role_title`, `expected_start_date`, `expected_end_date`, `mode` (ONSITE/REMOTE/HYBRID), `internship_type`, `supporting_documents` (at least one `{ name, url }`).
   - Optional: `location`, `stipend`, `company_linkedin`, `map_for_credits`, `offer_letter_received`, `reporting_authority_name`, `reporting_authority_designation`, `reporting_authority_email`, `reporting_authority_phone`.
3. On "Confirm & Add" submit: call `POST /api/internships` with form data. On success, append the returned object to `internships` state.
4. In the internship detail slide-over (`selectedIntern`), display: `company_name`, `role_title`, `expected_start_date`, `expected_end_date`, `mode`, `location`, `stipend`, `internship_type`, `map_for_credits`, `verification_status`, and `activity_status`.
5. Keep **"Request Document"** button in slide-over → navigate to `/bonafide-student`.
6. Workspace upload sync: after uploading file to Supabase storage, call `PATCH /api/internships/:id/documents` with full updated `supporting_documents` array and replace local internship state with API response.
7. Exit survey sync: on submit, call `PATCH /api/internships/:id/exit-survey` with survey payload. Backend persists `exit_survey` and sets `activity_status = 'Completed'`.
8. Credit lock behavior: if `map_for_credits` is true, lock exit survey until supporting documents contain both "Offer Letter" and "Completion Certificate", and `verification_status === 'VERIFIED'`.
9. Frontend naming cleanup: prefer explicit keys `reporting_authority_*` instead of legacy `reporting_xx1..4`. Backend currently supports legacy keys for compatibility, but frontend should migrate to explicit keys.
10. Document category UX: include `"Other"` in `DOCUMENT_CATEGORIES` if "Other always visible" behavior is required.

**Supporting Documents file upload** (allow multiple documents):
```javascript
// In the form, add this for uploading documents:
const handleDocumentUpload = async (file, documentName) => {
  const userId = JSON.parse(localStorage.getItem('user')).id;
  const path = `supporting-docs/${userId}/${Date.now()}_${file.name}`;
  const { error } = await supabase.storage.from('documents').upload(path, file, { upsert: true });
  if (error) throw error;
  const { data } = supabase.storage.from('documents').getPublicUrl(path);
  // Store this in formData.supporting_documents array as { name: documentName, url: data.publicUrl }
  return data.publicUrl; 
};
```

**APIs**:
- `GET /api/internships/my` → `{ success, data: [{ id, company_name, company_linkedin, role_title, expected_start_date, expected_end_date, mode, location, stipend, internship_type, map_for_credits, offer_letter_received, reporting_authority_name, reporting_authority_designation, reporting_authority_email, reporting_authority_phone, verification_status, activity_status, exit_survey, supporting_documents: [{name, url}], created_at, updated_at }] }`
- `POST /api/internships` → body: `{ company_name, role_title, expected_start_date, expected_end_date, mode, internship_type, supporting_documents: [{name, url}], location?, stipend?, company_linkedin?, map_for_credits?, offer_letter_received?, reporting_authority_name?, reporting_authority_designation?, reporting_authority_email?, reporting_authority_phone? }`
- `PATCH /api/internships/:id/documents` → body: `{ supporting_documents: [{name, url}] }`
- `PATCH /api/internships/:id/exit-survey` → body: `{ tech_stack: string[], project_summary: string, roles_skills: string, industry_mentors: string, learning_rating: 1..10 }`

---

### 3.4 `Bonafide.jsx` (currently: hardcoded mock requests array, custom form fields)

**Current state**: Has a request list showing 2 hardcoded items, and a New Request modal with title/fromDate/toDate/description fields. These fields do NOT match the backend. Has a nice `StatusStep` stepper component.

**Integration requirements**:

#### On Mount
1. Call `GET /api/requests/my` → populate `requests` state (replaces the hardcoded array).
2. Call `GET /api/internships/my` → populate `myInternships` state (for the internship selector).
3. Call `GET /api/requests/types/all` → populate `requestTypes` state (for the type selector).

#### Request List
Replace hardcoded fields with real API fields:
- `req.title` → `req.request_types.name` (e.g., "Bonafide Certificate")
- `req.from / req.to` → not in this endpoint; show `req.internships.company_name` and `req.internships.role_title` instead
- `req.status` → `req.status` (PENDING / ON_HOLD / APPROVED / REJECTED)
- Status badge mapping: `PENDING` = amber/yellow, `ON_HOLD` = orange, `APPROVED` = emerald, `REJECTED` = red
- `StatusStep` stepper: map to `Submitted → Review → Finalized`. Show "Review" as active when PENDING/ON_HOLD, "Finalized" as completed when APPROVED/REJECTED.
- If `req.status === 'ON_HOLD'`: show `req.incharge_comment` prominently under the card as a yellow alert box, and show a **"Resubmit"** button.

#### New Request Modal Form
Replace existing form fields entirely with:
1. **Select Internship** — dropdown from `myInternships`: show `company_name — role_title`. Stores `internship_id`.
2. **Select Request Type** — dropdown from `requestTypes`: show `name`. Stores `request_type_id`.
3. **Dynamic fields** — when a request type is selected, render its `form_schema_json.fields` dynamically:
   ```jsx
   {selectedType?.form_schema_json?.fields?.map(field => (
     <div key={field.name}>
       <label>{field.label}{field.required && ' *'}</label>
       <input
         type={field.type}
         required={field.required}
         value={payloadJson[field.name] || ''}
         onChange={e => setPayloadJson(prev => ({...prev, [field.name]: e.target.value}))}
       />
     </div>
   ))}
   ```
4. **Student Note** — optional textarea.
5. On submit: call `POST /api/requests` with `{ internship_id, request_type_id, payload_json: payloadJson, student_note }`. On success, prepend to `requests` state.

#### Resubmit Flow
When user clicks "Resubmit" on an ON_HOLD request:
1. Open a modal pre-filled with the data from `GET /api/requests/:id` (fetch on click to get latest `payload_json`).
2. Show the `incharge_comment` at the top of the modal so the student knows what to fix.
3. On submit: call `PUT /api/requests/:id/resubmit` with `{ payload_json, student_note }`.
4. On success: update that request in state with the returned data (status back to PENDING).

**APIs**:
- `GET /api/requests/my` → `{ success, data: [{ id, status, student_note, incharge_comment, created_at, request_types: { id, name, code }, internships: { id, company_name, role_title } }] }`
- `GET /api/requests/types/all` → `{ success, data: [{ id, code, name, form_schema_json: { fields: [{ name, type, label, required }] } }] }`
- `POST /api/requests` → body: `{ internship_id, request_type_id, payload_json, student_note }`
- `GET /api/requests/:id` → full detail with `request_submissions` array (get latest `payload_json`)
- `PUT /api/requests/:id/resubmit` → body: `{ payload_json, student_note }`

---

### 3.5 `FacultyHome.jsx` (currently: static hardcoded stat cards and activity list)

**Current state**: Shows 3 stat cards (Pending Approvals=12, Expiring Internships=05, Active Students=142) and a hardcoded "Recent Activity" feed. All data is static.

**Integration requirements**:
1. On mount: call `GET /api/incharge/dashboard?status=ALL`.
2. Replace the 3 stat card numbers:
   - "Pending Approvals" → `metrics.pending`
   - "Expiring Internships" → count of requests with `expected_end_date` within 7 days (or just use `metrics.on_hold` as a proxy if the internship date calculation is complex)
   - "Active Students" → `metrics.total` (or `data.length`)
3. Replace the "Recent Activity" feed with real recent requests from `data` (show last 4). Each item: student name, request type, company, created_at.
4. Each activity item's "Review" button should navigate passing the request `id` (use React Router's `useNavigate` with state: `navigate('/document-faculty', { state: { requestId: req.id } })`). *Note: for specific types you could route to `/od-faculty` or `/bonafide-faculty` based on `req.request_types.name`, but routing to `/document-faculty` as a master list is also fine.*
5. Add a status filter — replace the "Quick Actions" sidebar with tab buttons (ALL / PENDING / ON_HOLD / APPROVED) that re-fetch from `GET /api/incharge/dashboard?status=<STATUS>`.
6. **Update Links**: Update the static links in `FacultyHome.jsx` to point to the correct routes. For example, change "Intern Tracker" to "Document Verification" (`/document-faculty`), "LOR Requests" to "Bonafide Requests" (`/bonafide-faculty`), and "Credit Mapper" to "OD Requests" (`/od-faculty`).

**API**: `GET /api/incharge/dashboard?status=PENDING` → `{ success, metrics: { total, pending, approved, on_hold }, data: [{ id, status, created_at, request_types: { name, code }, internships: { company_name, role_title }, student_profiles: { full_name, reg_no, dept, year } }] }`

---

### 3.6 `DocumentVerification.jsx`, `OdRequests.jsx`, and `BonafideRequests.jsx`

**Current state**: These are currently empty or completely new placeholder files that replace the single `StudentTracker.jsx` concept. 

**Integration requirements**:
Since the frontend structure split the tracker into three routing pages (`/document-faculty`, `/od-faculty`, `/bonafide-faculty`):
- `DocumentVerification.jsx` now acts as the master list for **Internship Verification**. It fetches all internships (`GET /api/incharge/internships`) to verify multi-document uploads for internships.
- `OdRequests.jsx` and `BonafideRequests.jsx` filter document/leave requests fetching from `GET /api/incharge/dashboard?status=ALL`.

1. On mount: call `GET /api/incharge/dashboard?status=ALL` to get all requests for the table. *(Filter `data` on the frontend depending on which page we are on: e.g., `requests.filter(req => req.request_types.name.includes('OD'))` for `OdRequests.jsx`)*.
2. Build a table list UI mapping:
   - Student & ID → `student_profiles.full_name` + `student_profiles.reg_no`
   - Company & Role → `internships.company_name` + `internships.role_title`
   - "Status" column → Status badge (PENDING/ON_HOLD/APPROVED/REJECTED) using colored `<span>` tags.
   - "Type" column → `request_types.name`
   - "Action" button → "Review" button to open the details slide-over or modal.
3. The "Review / Eye" button: fetch `GET /api/requests/:id` and set as `selectedRequest`. The slide-over shows the full request detail.
4. In the slide-over, display real data:
   - Header: student `full_name`, `reg_no`, `dept`, year
   - Body: request type name, internship company + role, latest `payload_json` shown as key-value pairs (these are the dynamic form fields submitted by the student).
   - Show "Status History" (from `request_status_history`).
   - Show "Submission History" / Timeline (from `request_submissions`).
5. Include three action buttons: **Approve** (green), **On Hold** (orange), **Reject** (red).
6. Clicking any action button: show a small inline textarea for `incharge_comment`, then on confirm call `PUT /api/incharge/requests/:id/status` with `{ status: 'APPROVED'|'ON_HOLD'|'REJECTED', incharge_comment }`.
7. On success: close slide-over, show a success message, refresh the table by re-fetching.

*Tip: You can build shared components for requests (`RequestsTable`, `RequestSlideOver`) and separate ones for internships (`InternshipsTable`, `InternshipSlideOver`) to keep the page files DRY!*

**APIs**:
- `GET /api/incharge/dashboard?status=ALL` (for table data list)
- `GET /api/requests/:id` (for slide-over detail)
- `PUT /api/incharge/requests/:id/status` (body: `{ status, incharge_comment }`)

---

### 3.7 `FacultyProfile.jsx` (currently: hardcoded Dr. Alan Turing data, display-only)

**Current state**: Shows a profile card with hardcoded name/role/email. Has "Expertise Tags" and "Mentorship Archive" sections (not backed by API).

**Integration requirements**:
1. On mount: call `GET /api/auth/me` to get `email` and `role`.
2. Also try to load incharge profile data — make a request to see if profile exists (you can infer from whether the incharge has taken any action, or simply try to get their profile from the dashboard). Since there's no `GET /api/incharge/profile` endpoint, show what's available from `auth/me` and allow editing.
3. Add an "Edit Profile" button that opens a modal (similar to existing "Expertise Tags" card area) with fields:
   - `full_name` (text, required)
   - `designation` (text)
   - `phone` (text)
4. On save: call `POST /api/incharge/profile` with `{ full_name, designation, phone }`.
5. Replace hardcoded "Dr. Alan Turing" with state-loaded data. Show email from `auth/me`.
6. "Expertise Tags" and "Mentorship Archive" sections can remain as static/decorative UI — no backend for them.

**APIs**:
- `GET /api/auth/me` → `{ success, data: { id, email, role, is_active } }`
- `POST /api/incharge/profile` → body: `{ full_name, designation, phone }` → `{ success, data: { user_id, full_name, designation, phone } }`

---

## Complete Backend API Reference

Base URL: `http://localhost:5001`
All responses: `{ success: boolean, data: any }` or `{ success: false, error: string }`
Protected routes need: `Authorization: Bearer <access_token>` header

| Method | Endpoint | Auth | Role | Description |
|---|---|---|---|---|
| POST | `/api/auth/register` | No | - | Register user |
| POST | `/api/auth/login` | No | - | Login, get token |
| GET | `/api/auth/me` | Yes | Any | Get current user |
| GET | `/api/students/profile` | Yes | STUDENT | Get own profile |
| POST | `/api/students/profile` | Yes | STUDENT | Upsert profile |
| POST | `/api/internships` | Yes | STUDENT | Add internship (extended schema) |
| GET | `/api/internships/my` | Yes | STUDENT | List own internships |
| PATCH | `/api/internships/:id/documents` | Yes | STUDENT | Update own internship documents |
| PATCH | `/api/internships/:id/exit-survey` | Yes | STUDENT | Submit exit survey + mark completed |
| GET | `/api/internships/:id` | Yes | STUDENT+INCHARGE | Get one internship |
| GET | `/api/requests/types/all` | Yes | Any | Get document types |
| GET | `/api/requests/my` | Yes | STUDENT | **List own requests** |
| POST | `/api/requests` | Yes | STUDENT | Submit new request |
| GET | `/api/requests/:id` | Yes | STUDENT+INCHARGE | Get request + history |
| PUT | `/api/requests/:id/resubmit` | Yes | STUDENT | Resubmit ON_HOLD request |
| POST | `/api/incharge/profile` | Yes | INCHARGE | Upsert incharge profile |
| GET | `/api/incharge/dashboard` | Yes | INCHARGE | Dashboard + metrics |
| GET | `/api/incharge/guidelines/download` | Yes | INCHARGE | Download faculty internship guidelines PDF |
| GET | `/api/incharge/internships` | Yes | INCHARGE | Get all internships for verification |
| PUT | `/api/incharge/internships/:id/verify` | Yes | INCHARGE | Set internship verification status + optional `verification_comment` |
| PUT | `/api/incharge/requests/:id/status` | Yes | INCHARGE | Approve/Reject/Hold |

---

## Request Status State Machine

```
PENDING  →  ON_HOLD    (incharge puts on hold)
PENDING  →  APPROVED   (incharge approves)
PENDING  →  REJECTED   (incharge rejects)
ON_HOLD  →  PENDING    (student resubmits — automatic)
PENDING  →  APPROVED   (incharge approves resubmission)
```

- Only allow Incharge action buttons that make sense for current status (e.g., don't show "On Hold" for an already ON_HOLD request).
- `PUT /api/incharge/requests/:id/status` returns 400 if same status is set again.

---

## Error Handling Rules

| HTTP Status | Frontend Action |
|---|---|
| 200 / 201 | Show data / success |
| 400 | Show `error` from response inline |
| 401 | Clear localStorage → redirect to `/login` |
| 403 | Show "Access denied" |
| 404 | Show empty state (e.g., "No profile yet") |
| 409 | Show "Email already in use" |
| 500 | Show "Something went wrong, please try again" |

Add a global fetch error interceptor pattern — in every `try/catch`, if error message includes "401" or `res.status === 401`, call logout logic.

---

## Key Implementation Notes

1. **Route `/my` vs `/:id`** — `GET /api/requests/my` must be registered BEFORE `GET /api/requests/:id` in the backend router (already done). Just ensure you call the right endpoint.
2. **Dynamic forms** — The `form_schema_json.fields` array from `GET /api/requests/types/all` is the single source of truth for what inputs to render. Field `type` values are `"text"` or `"number"` — map directly to HTML `<input type={field.type}>`.
3. **Supabase Storage** — Before file uploads work, the project owner must create a public bucket named `documents` in the Supabase Dashboard → Storage.
4. **Internship validation** — Backend enforces required internship fields (`company_name`, `role_title`, `expected_start_date`, `expected_end_date`, `mode`, `internship_type`) and at least one supporting document.
5. **Offer letter received mapping** — Backend stores `offer_letter_received` as boolean. Frontend may send `"Yes"/"No"` or boolean values.
6. **Token expiry** — Supabase JWTs expire after 1 hour. If a 401 is received mid-session, clear local storage and redirect to login. For production, implement token refresh using `supabase.auth.refreshSession()`.

---

## Latest Updates (2026-03-27)

### Implemented Fixes

1. **In-charge logout now works**
   - File: `client/src/Pages/Faculty/FacultyNavbar.jsx`
   - Added `useNavigate`, `handleLogout`, and button `onClick`.
   - Logout behavior now clears:
     - `localStorage.access_token`
     - `localStorage.user`
   - Redirects to `/login`.

2. **Student "Add Missing Document" workspace flow stabilized**
   - File: `client/src/Pages/Student/MyInternship.jsx`
   - Added upload timeout protection to prevent indefinite loading spinner.
   - After Supabase upload succeeds, frontend now syncs documents to backend:
     - `PATCH /api/internships/:id/documents`
     - Body: `{ supporting_documents: [...] }`
   - Added stronger error surfacing and ensured loader reset in `finally`.
   - Upload input is reset after each attempt to allow immediate retry.

### Frontend Behavior Expectations (Post-Fix)

1. In internship workspace modal, uploading a missing document should:
   - Show spinner while uploading.
   - Stop spinner on success or failure.
   - Persist document after page refresh (because backend is now patched).

2. If upload/network stalls, user should get a timeout error instead of endless loading.

### Backend Dependency Check

For workspace document sync to persist correctly, this endpoint must exist and be deployed:
- `PATCH /api/internships/:id/documents` (student-owned internship only)

### Additional Faculty-Side Updates (2026-03-27)

1. **Recent Activity → Internship Verification deep-link**
   - `FacultyHome.jsx` now navigates with `state.internshipId`.
   - `DocumentVerification.jsx` now auto-opens the internship review slide-over when that state is present.
   - Fixed initialization order in `DocumentVerification.jsx` (`useLocation()` is now resolved before initializing `autoOpenInternshipId`).

2. **Faculty guidelines PDF download implemented**
   - Backend:
     - Route: `GET /api/incharge/guidelines/download`
     - Controller: `downloadFacultyGuidelines`
   - Frontend:
     - `FacultyHome.jsx` "Download PDF" button now downloads `faculty_internship_guidelines.pdf`.

3. **Verification page filters cleaned and stabilized**
   - `DocumentVerification.jsx`:
     - Quick toggles now toggle OFF when clicked again.
     - Replaced roll number start/end with one numeric roll number search field (`reg_no`) and updated behavior to exact-or-prefix matching.
     - Removed department dropdown filter.
     - Batch labels now render as `Batch <year> (Year <n>)` (example: Year 3 -> Batch 2027).
     - Updated search UX copy to avoid “global search” over-promising.

4. **Faculty-to-student correction loop expanded for internships**
   - `InternshipSlideOver.jsx` now supports `verification_comment` while verifying/requesting changes/rejecting.
   - Added **Request Changes** action (keeps internship in `PENDING` with a mandatory correction note).
   - Reject action requires a correction note.
   - Student page (`MyInternship.jsx`) now surfaces faculty correction notes when status is `REJECTED`.

5. **Insights page upgraded from static mock to live analytics**
   - `FacultyInsights.jsx` now loads real data from `GET /api/incharge/internships`.
   - Added on-demand time windows (All / 90d / 30d).
   - Added CSV export (`Export Insights` button).
   - Removed old static cycle button and placeholder forecast CTA.

6. **Faculty profile simplified**
   - `FacultyProfile.jsx` no longer shows static mentorship/expertise sections.
   - Focuses on editable profile fields connected to backend.

7. **OD and Bonafide pages cleanup**
   - Removed department filter dropdown from `OdRequests.jsx` and `BonafideRequests.jsx`.
   - Reduced title redundancy and kept request queues focused on actionable status/search.

8. **Backend filter parity cleanup**
   - `GET /api/incharge/dashboard` no longer applies `dept` query filtering and no longer includes department in free-text `q` search fields.
   - `GET /api/incharge/internships` no longer supports `dept`, `reg_no_start`, or `reg_no_end` filters.
   - Internship free-text `q` search no longer includes department field, matching frontend filter structure.

9. **Faculty home action panel simplified**
   - Replaced quick navigation style block with a non-navigation **Faculty Snapshot** summary panel.
   - Clarified title-card wording (`On Hold Requests`) to remove ambiguity from expiring-internship phrasing.

### Migration Needed For Faculty Comments

Apply this migration to persist internship verification feedback:
- `server/supabase/migrations/20260327162000_add_verification_comment_to_internships.sql`
