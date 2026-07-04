# Debug Session: dish-save-fail

Status: OPEN

## Symptom
- When adding a dish, the form does not save the dish successfully.

## Initial Hypotheses
- The submit handler exits early because form validation fails before the Firestore write starts.
- Image upload to Firebase Storage fails, so the save flow never reaches `addDish(...)`.
- Firestore write fails due to security rules, missing auth state, or an invalid restaurant ID.
- The AI/photo preprocessing or field transformation produces invalid data that breaks the save request.
- The save actually succeeds, but the dashboard/query path fails to refresh so it appears unsaved.

## Evidence Plan
- Instrument the add-dish submit flow, storage upload step, and Firestore write step.
- Capture auth state, restaurant ID, payload shape, and Firebase error codes/messages.
- Reproduce once and inspect the logs before changing any business logic.

## Evidence Collected
- User reported the save button keeps spinning instead of failing fast or succeeding.
- UI instrumentation narrowed the stall point to `Uploading photo...`.
- This confirms the save flow is blocking before the Firestore `addDish(...)` write and before dashboard refresh behavior matters.
- The project had Firestore rules configured, but no `storage.rules` file and no Storage entry in `firebase.json`.

## Confirmed / Rejected
- Confirmed: the hang is in the Firebase Storage upload stage.
- Rejected: simple form validation failure.
- Rejected: Firestore write as the first failing step.

## Fix Applied
- Added `storage.rules` with owner-only writes for `dishes/{restaurantId}/...` paths and public reads.
- Added Storage rules wiring to `firebase.json`.
- Kept temporary save-stage instrumentation in `AddDish.jsx` so verification can show whether the upload step now completes.

## Required Deployment Step
- Deploy Storage rules so Firebase actually uses the new rules:
  - `npx firebase-tools deploy --only storage`

## Additional Evidence
- The configured bucket format `technorphic-menu.firebasestorage.app` is valid for newer Firebase projects, so the bucket name format itself is not the likely bug.
- Firebase docs now state that Cloud Storage for Firebase requires a Blaze plan for project access, and Spark-plan projects receive Storage access failures until upgraded.
- Firebase docs also list Storage setup failures like `bucket-not-found`, `project-not-found`, `unauthorized`, and `quota-exceeded` as common upload blockers.

## Updated Best Explanation
- Most likely blockers now are external Firebase Storage configuration:
  - Storage has not been enabled/provisioned in the Firebase project, or
  - the project is still on Spark instead of Blaze, or
  - the new Storage rules were not yet deployed.

## Confirmed Evidence
- Browser error now explicitly shows Firebase Storage CORS failure on the upload request:
  - preflight request to `firebasestorage.googleapis.com` fails for origin `https://4dvzhs-ip-223-190-83-32.tunnelmole.net`
- This explains why the UI stays stuck at `Uploading photo...`: the browser blocks the upload before Firebase Storage can complete.

## Confirmed Root Cause
- Dish saving is currently blocked by Firebase Storage CORS for the tunnel origin.
- This is separate from Firestore and separate from dish form validation.

## Fix Direction
- Apply bucket CORS config for the current browser origin or test uploads from `localhost`.
- Keep Storage rules deployed as well, since CORS and rules are separate requirements.

## Firebase CLI Evidence
- Running `npx firebase-tools deploy --only storage` returned:
  - `Error: Firebase Storage has not been set up on project 'technorphic-menu'.`
- This confirms Firebase Storage is not initialized in the project yet, so uploads cannot work regardless of app code.

## Final Root Cause
- Firebase Storage is not set up for the project.
- Because the bucket does not exist yet, Storage rules cannot deploy and dish photo uploads cannot succeed.
